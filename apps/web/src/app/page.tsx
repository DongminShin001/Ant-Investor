import { Dashboard } from "@/components/Dashboard";
import { CalendarPanel, MacroPanel, MoodMeter, ProTeaser } from "@/components/SidePanels";
import { getSampleCards, SAMPLE_UPDATED_AT } from "@/lib/sample-data";

export default function Home() {
  return (
    <Dashboard
      stocks={getSampleCards()}
      updatedAt={SAMPLE_UPDATED_AT}
      side={
        <>
          <MoodMeter />
          <MacroPanel />
          <CalendarPanel />
          <ProTeaser />
        </>
      }
    />
  );
}
