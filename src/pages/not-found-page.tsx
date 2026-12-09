import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export function NotFoundPage() {
  return (
    <div className="pt-8">
      <EmptyState
        icon={<Compass aria-hidden />}
        title="Página não encontrada"
        description="O caminho que você tentou acessar não existe."
        action={
          <Link to="/">
            <Button>Voltar para a jornada</Button>
          </Link>
        }
      />
    </div>
  );
}
