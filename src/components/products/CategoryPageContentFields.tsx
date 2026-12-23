import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORY_CONTENT_MAX,
  CATEGORY_FAQ_MAX,
  type CategoryFaqItem,
} from "@/lib/store/storeCategoryContent";

interface Props {
  content: string;
  onContentChange: (v: string) => void;
  faq: CategoryFaqItem[];
  onFaqChange: (v: CategoryFaqItem[]) => void;
}

/** Texto e perguntas frequentes que a loja mostra no fim da página da categoria. */
export function CategoryPageContentFields({
  content,
  onContentChange,
  faq,
  onFaqChange,
}: Props) {
  const update = (i: number, patch: Partial<CategoryFaqItem>) =>
    onFaqChange(faq.map((f, n) => (n === i ? { ...f, ...patch } : f)));
  return (
    <Card className="space-y-4 p-4">
      <div className="space-y-1.5">
        <Label htmlFor="category-page-content">Texto da página na loja</Label>
        <Textarea
          id="category-page-content"
          rows={6}
          maxLength={CATEGORY_CONTENT_MAX}
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          placeholder="Para quem serve, como escolher, diferença entre tipos..."
        />
        <p className="text-xs text-muted-foreground">
          Aparece depois dos produtos. Deixe uma linha em branco entre
          parágrafos, comece um título com «## » e escreva ligações assim:
          [texto](/store/...). A «Descrição» acima continua a ser a que o Google
          mostra.
        </p>
      </div>
      <div className="space-y-3">
        <p className="text-sm font-medium">Perguntas frequentes</p>
        {faq.map((f, i) => (
          <div key={i} className="space-y-2 rounded-lg border p-3">
            <div className="flex gap-2">
              <Input
                aria-label={`Pergunta ${i + 1}`}
                placeholder="Pergunta"
                value={f.question}
                onChange={(e) => update(i, { question: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover pergunta ${i + 1}`}
                onClick={() => onFaqChange(faq.filter((_, n) => n !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <Textarea
              aria-label={`Resposta ${i + 1}`}
              placeholder="Resposta"
              rows={2}
              value={f.answer}
              onChange={(e) => update(i, { answer: e.target.value })}
            />
          </div>
        ))}
        {faq.length < CATEGORY_FAQ_MAX && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onFaqChange([...faq, { question: "", answer: "" }])}
          >
            <Plus className="mr-1 h-4 w-4" />
            Acrescentar pergunta
          </Button>
        )}
      </div>
    </Card>
  );
}
