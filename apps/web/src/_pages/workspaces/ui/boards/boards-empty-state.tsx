import { Empty } from "@/shared/ui/ai-chat-panel/ai-chat-panel.stories";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";
import { LayoutGrid } from "lucide-react";

const BoardsEmptyState = () => {
  return (
    <section className="flex bg-(--color-surface) border border-border border-dashed min-w-0  min-h-0 flex-1 justify-center items-center rounded-lg">
      <EmptyState
        icon={<LayoutGrid />}
        title="Досок пока нет"
        description="Создайте первую доску и пригласите команду"
        action={<Button variant="accent">Создать доску</Button>}
      />
    </section>
  );
};

export default BoardsEmptyState;
