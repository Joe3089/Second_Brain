import { Suspense } from "react";
import { ReishiAgent } from "@/components/reishi/reishi-agent";
import { AccessGate } from "@/components/shared/access-gate";

export const instant = false;

export default function ReishiPage() {
  return (
    <AccessGate module="reishi">
      <Suspense>
        <ReishiAgent />
      </Suspense>
    </AccessGate>
  );
}
