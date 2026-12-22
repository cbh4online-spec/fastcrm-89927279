// A app é desenhada só no browser (o root envolve tudo em <ClientOnly>), por isso o
// servidor nunca chega a renderizar uma página. As rotas usam
//   lazy(() => (import.meta.env.SSR ? (ssrPageStub as never) : import("@/pages/X")))
// para que o código das páginas não entre na parte de servidor, que tem um limite de
// 64 MiB. A condição tem de ficar escrita na própria rota: só assim a construção do
// servidor elimina o import().
// As páginas de entrada mais usadas (login, Caixa de entrada, loja) são importadas diretamente:
//   const X = import.meta.env.SSR ? EmptyPage : XPage;
// Assim o HTML inclui logo os pedidos do código da página, em vez de ele só ser pedido depois
// de a aplicação arrancar. No servidor o import não usado é eliminado na mesma.
export const EmptyPage = () => null;

export const ssrPageStub: Promise<{ default: typeof EmptyPage }> = Promise.resolve({
  default: EmptyPage,
});
