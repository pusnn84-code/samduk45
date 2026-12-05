export type BibleReadingState = {
  date: string;
  observedAt?: string;
  completed: boolean;
  completedPeople: { name: string }[];
  progress: { completedDays: number; totalDays: number };
  sharing: string | null;
  sharingAnonymous: boolean;
  sharedLines: { id: string; name: string; text: string; isOwn: boolean; empathyCount: number; commentCount?: number; hasEmpathized: boolean; anonymous?: boolean }[];
};

export type BibleReadingUpdate =
  | { date: string; completed: boolean; sharing?: string | null; sharingAnonymous?: boolean }
  | { date: string; completed?: boolean; sharing: string | null; sharingAnonymous?: boolean };

export type ReadingParticipant={id:string;name:string;samName:string|null;completedDays:number};
export type ReadingParticipantGroup={completedDays:number;percent:number;people:ReadingParticipant[]};
export type ReadingCompletionRecord={cycleStart:string;cycleEnd:string;title:string;totalDays:number;people:ReadingParticipant[]};
export type ReadingPeopleState={cycleStart:string;totalDays:number;participants:ReadingParticipant[];ownCompletedDates:string[];completionRecords:ReadingCompletionRecord[]};
