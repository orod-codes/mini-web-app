export interface Wallpaper {
  id: string;
  url: string;
  title: string;
  category: string;
}

export interface Ringtone {
  id: string;
  title: string;
  artist: string;
  duration: string;
  url: string;
  category: string;
  coverUrl: string;
}

export interface Verse {
  reference: string;
  text?: string;
}

export type Category = string;
