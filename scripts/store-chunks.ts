// Junta o código das páginas da loja em poucos ficheiros. Sem isto, cada ícone e cada pequeno módulo
// partilhado com o CRM saía num ficheiro próprio: abrir uma loja pedia mais de 200 ficheiros, a maior
// parte só depois de o código da página chegar.
import type { Plugin } from "vite";

/** O que interessa de um módulo para saber que outros ele carrega mesmo. */
export interface ModuleUsage {
  /** Importações usadas pelo próprio código: ficheiro e nomes («*» = tudo). */
  uses: { id: string; names: readonly string[] }[];
  /** Nomes que só passam por aqui (`export { a } from "./a"`): nome → origem. */
  reexports: ReadonlyMap<string, { id: string; name: string }>;
  /** `export * from`. */
  stars: readonly string[];
  /** Nomes definidos no próprio módulo. */
  own: ReadonlySet<string>;
}

export interface UsageGraph {
  usage(id: string): Promise<ModuleUsage | null>;
}

export type StoreChunkName =
  | "i18n"
  | "app-base"
  | "store-shared"
  | "store-common"
  | "store-list"
  | "product-shared"
  | "store-product";

/**
 * Os módulos que as entradas carregam, só pelos nomes usados: um índice como o do lucide-react
 * (que reexporta 1.500 ícones) não arrasta os que ninguém pediu.
 */
export async function reach(
  graph: UsageGraph,
  roots: Iterable<string>,
): Promise<Set<string>> {
  const seen = new Set<string>();
  const asked = new Set<string>();
  const queue: { id: string; name: string }[] = [...roots].map((id) => ({
    id,
    name: "*",
  }));

  const exportsName = async (
    id: string,
    name: string,
    visited = new Set<string>(),
  ): Promise<boolean> => {
    if (visited.has(id)) return false;
    visited.add(id);
    const m = await graph.usage(id);
    if (!m) return false;
    if (m.own.has(name) || m.reexports.has(name)) return true;
    for (const star of m.stars)
      if (await exportsName(star, name, visited)) return true;
    return false;
  };

  while (queue.length) {
    const { id, name } = queue.pop()!;
    const key = `${name}\0${id}`;
    if (asked.has(key)) continue;
    asked.add(key);
    const m = await graph.usage(id);
    if (!m) continue;

    const through = m.reexports.get(name);
    if (through && !m.own.has(name)) {
      queue.push(through);
      continue;
    }
    if (name === "*") {
      for (const target of m.reexports.values()) queue.push(target);
      for (const star of m.stars) queue.push({ id: star, name: "*" });
    } else if (!m.own.has(name) && m.stars.length) {
      const matches: string[] = [];
      for (const star of m.stars)
        if (await exportsName(star, name)) matches.push(star);
      if (matches.length) {
        for (const star of matches) queue.push({ id: star, name });
        continue;
      }
    }
    if (seen.has(id)) continue;
    seen.add(id);
    for (const use of m.uses)
      for (const used of use.names) queue.push({ id: use.id, name: used });
  }
  return seen;
}

/**
 * Ficheiro de cada módulo das páginas da loja (os outros seguem a divisão automática). Cada grupo só importa
 * de si próprio ou dos anteriores, por isso não há ciclos entre ficheiros:
 * - i18n: textos do CRM. A raiz importa-os sem usar nomes e o empacotador retira essa importação, mas juntava-os
 *   na mesma ao app-base; num ficheiro à parte, só os carregam as páginas que os usam;
 * - app-base: o que todas as páginas carregam, mais o pouco que a loja partilha com o login e o registo
 *   (senão essas páginas levavam o store-shared por causa de meia dúzia de ícones);
 * - store-shared: usado pela lista da loja e também por outras páginas (componentes base, ícones);
 * - product-shared: o mesmo, para o que só a ficha de produto usa;
 * - store-common: só da loja, usado pela lista e pela ficha;
 * - store-list / store-product: só de uma das duas.
 */
export async function assignStoreChunks(
  graph: UsageGraph,
  roots: {
    i18n: Iterable<string>;
    entries: Iterable<string>;
    login: Iterable<string>;
    list: Iterable<string>;
    product: Iterable<string>;
    /** Entradas que não são da loja (páginas do CRM, portais, site). */
    elsewhere: Iterable<string>;
  },
): Promise<Map<string, StoreChunkName>> {
  const base = await reach(graph, roots.entries);
  const list = await reach(graph, roots.list);
  const product = await reach(graph, roots.product);
  const login = await reach(graph, roots.login);
  const elsewhere = await reach(graph, roots.elsewhere);

  const chunks = new Map<string, StoreChunkName>();
  for (const id of await reach(graph, roots.i18n)) chunks.set(id, "i18n");
  for (const id of base) chunks.set(id, "app-base");
  for (const id of new Set([...list, ...product])) {
    if (base.has(id)) continue;
    if (login.has(id)) chunks.set(id, "app-base");
    else if (elsewhere.has(id))
      chunks.set(id, list.has(id) ? "store-shared" : "product-shared");
    else if (list.has(id) && product.has(id)) chunks.set(id, "store-common");
    else chunks.set(id, list.has(id) ? "store-list" : "store-product");
  }
  return chunks;
}

interface AstNode {
  type: string;
  source?: unknown;
  specifiers?: unknown;
  local?: unknown;
  imported?: unknown;
  exported?: unknown;
  declaration?: unknown;
  declarations?: unknown;
  id?: unknown;
  properties?: unknown;
  elements?: unknown;
  left?: unknown;
  value?: unknown;
  argument?: unknown;
}

const nameOf = (node: unknown) => {
  const n = node as { name?: string; value?: string };
  return n.name ?? n.value ?? "";
};

function declaredNames(declaration: AstNode): string[] {
  if (declaration.type === "VariableDeclaration") {
    const found: string[] = [];
    const visit = (pattern: AstNode | null) => {
      if (!pattern) return;
      if (pattern.type === "Identifier") found.push(nameOf(pattern));
      else if (pattern.type === "ObjectPattern")
        for (const p of pattern.properties as AstNode[])
          visit((p.type === "RestElement" ? p.argument : p.value) as AstNode);
      else if (pattern.type === "ArrayPattern")
        for (const e of pattern.elements as (AstNode | null)[]) visit(e);
      else if (pattern.type === "AssignmentPattern")
        visit(pattern.left as AstNode);
      else if (pattern.type === "RestElement")
        visit(pattern.argument as AstNode);
    };
    for (const d of declaration.declarations as AstNode[])
      visit(d.id as AstNode);
    return found;
  }
  return declaration.id ? [nameOf(declaration.id)] : [];
}

/** Importações e exportações de um módulo, ainda com os endereços como estão escritos. */
export function readModuleUsage(program: { body: unknown }) {
  const imports = new Map<string, { source: string; name: string }>();
  const reexports = new Map<string, { source: string; name: string }>();
  const localExports: { local: string; exported: string }[] = [];
  const stars: string[] = [];
  const own = new Set<string>();

  for (const node of program.body as AstNode[]) {
    const source = node.source ? nameOf(node.source) : "";
    if (node.type === "ImportDeclaration") {
      // Sem nomes (`import "./x"`) não conta: se o módulo tiver efeitos, o empacotador junta-o a quem o pede.
      for (const s of node.specifiers as AstNode[])
        imports.set(nameOf(s.local), {
          source,
          name:
            s.type === "ImportDefaultSpecifier"
              ? "default"
              : s.type === "ImportNamespaceSpecifier"
                ? "*"
                : nameOf(s.imported),
        });
    } else if (node.type === "ExportAllDeclaration") {
      if (node.exported)
        reexports.set(nameOf(node.exported), { source, name: "*" });
      else stars.push(source);
    } else if (node.type === "ExportNamedDeclaration") {
      for (const s of (node.specifiers as AstNode[]) ?? []) {
        const local = nameOf(s.local);
        const exported = nameOf(s.exported);
        if (source) reexports.set(exported, { source, name: local });
        else localExports.push({ local, exported });
      }
      if (node.declaration)
        for (const name of declaredNames(node.declaration as AstNode))
          own.add(name);
    } else if (node.type === "ExportDefaultDeclaration") {
      own.add("default");
    }
  }
  for (const { local, exported } of localExports) {
    const imported = imports.get(local);
    if (imported) reexports.set(exported, imported);
    else own.add(exported);
  }
  return { imports: [...imports.values()], reexports, stars, own };
}

const I18N = "/src/i18n/index.ts";
const LIST_PAGE = "/src/pages/store/StorePage.tsx";
const PRODUCT_PAGE = "/src/pages/store/StoreProductPage.tsx";
/**
 * O que as rotas-mãe da loja mostram à volta de qualquer página. Fica no store-common, e assim o HTML já pede
 * esse ficheiro: a lista de ficheiros a antecipar só tem os que a rota importa diretamente.
 */
const STORE_LAYOUT = [
  "/src/contexts/StoreCartContext.tsx",
  "/src/components/store/theme/StoreThemeScope.tsx",
];
/** Páginas de entrada do CRM. */
const LOGIN_PAGES = /\/src\/pages\/(Auth|Login|Signup)\.tsx$/;

const path = (id: string) => id.split("?")[0]!.replaceAll("\\", "/");
/** Páginas e rotas da loja: o que só elas usam não conta como código partilhado com o CRM. */
const isStoreEntry = (id: string) =>
  /\/src\/(pages|routes)\/store\//.test(path(id));

const PRIORITY: StoreChunkName[] = [
  "store-product",
  "store-list",
  "store-common",
  "product-shared",
  "store-shared",
  "app-base",
  "i18n",
];

export function storeChunksPlugin(): Plugin {
  let chunks = new Map<string, StoreChunkName>();
  return {
    name: "fastcrm:store-chunks",
    apply: "build",
    applyToEnvironment: (environment) => environment.name === "client",
    async renderStart() {
      const cache = new Map<string, Promise<ModuleUsage | null>>();
      const load = async (id: string): Promise<ModuleUsage | null> => {
        const info = this.getModuleInfo(id);
        if (!info?.code) return null;
        let found: ReturnType<typeof readModuleUsage>;
        try {
          found = readModuleUsage(this.parse(info.code));
        } catch {
          // Não é JavaScript (JSON, estilos): conta como módulo sem importações.
          return { uses: [], reexports: new Map(), stars: [], own: new Set() };
        }
        const resolved = new Map<string, string | null>();
        const target = async (source: string) => {
          if (!resolved.has(source))
            resolved.set(source, (await this.resolve(source, id))?.id ?? null);
          return resolved.get(source)!;
        };
        const uses = new Map<string, Set<string>>();
        for (const { source, name } of found.imports) {
          const to = await target(source);
          if (to) uses.set(to, (uses.get(to) ?? new Set()).add(name));
        }
        const reexports = new Map<string, { id: string; name: string }>();
        for (const [name, from] of found.reexports) {
          const to = await target(from.source);
          if (to) reexports.set(name, { id: to, name: from.name });
        }
        const stars: string[] = [];
        for (const source of found.stars) {
          const to = await target(source);
          if (to) stars.push(to);
        }
        return {
          uses: [...uses].map(([to, names]) => ({ id: to, names: [...names] })),
          reexports,
          stars,
          own: found.own,
        };
      };
      const graph: UsageGraph = {
        usage: (id) => {
          if (!cache.has(id)) cache.set(id, load(id));
          return cache.get(id)!;
        },
      };

      const ids = [...this.getModuleIds()];
      const dynamic = new Set(
        ids.flatMap((id) => [
          ...(this.getModuleInfo(id)?.dynamicallyImportedIds ?? []),
        ]),
      );
      const endingWith = (file: string) =>
        ids.filter((id) => path(id).endsWith(file));
      const layout = STORE_LAYOUT.flatMap(endingWith);
      chunks = await assignStoreChunks(graph, {
        i18n: endingWith(I18N),
        entries: ids.filter((id) => this.getModuleInfo(id)?.isEntry),
        login: ids.filter((id) => LOGIN_PAGES.test(path(id))),
        list: [...layout, ...endingWith(LIST_PAGE)],
        product: [...layout, ...endingWith(PRODUCT_PAGE)],
        elsewhere: [...dynamic].filter((id) => !isStoreEntry(id)),
      });
    },
    outputOptions(options) {
      return {
        ...options,
        codeSplitting: {
          groups: PRIORITY.map((name, priority) => ({
            name,
            priority: priority + 1,
            test: (id: string) => chunks.get(id) === name,
            // Senão levava também o React, e o app-base passava a precisar dos textos do CRM.
            ...(name === "i18n"
              ? { includeDependenciesRecursively: false }
              : {}),
          })),
        },
      };
    },
  };
}
