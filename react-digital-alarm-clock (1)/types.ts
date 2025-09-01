export type TimeFormat = '12h' | '24h';

export interface Alarm {
  id: number;
  time: string; // "HH:MM"
  name: string;
  isActive: boolean;
}

export interface AlarmSound {
  name: string;
  url: string;
}
