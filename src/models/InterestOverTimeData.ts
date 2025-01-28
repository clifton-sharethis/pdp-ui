export type InterestOverTimeData = {
  eventsByDate: {
    [date: string]: number;
  };
  eventsPerDay: number;
  eventsPerMonth: number;
  eventsPerWeek: number;
};
