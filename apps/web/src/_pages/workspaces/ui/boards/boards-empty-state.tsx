import { LayoutGrid } from "lucide-react";

import { Empty } from "@/shared/ui/ai-chat-panel/ai-chat-panel.stories";
import { Button } from "@/shared/ui/button";
import { EmptyState } from "@/shared/ui/empty-state";

const BoardsEmptyState = () => {
  return (
    <section className="border-border flex min-h-0 min-w-0 flex-1 items-center justify-center rounded-lg border border-dashed bg-(--color-surface)">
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
