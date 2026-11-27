import { AppMarker } from './AppMarker.js';
import { GustCall } from './GustCall.js';
import { MarketEvent } from './MarketEvent.js';
import { Person } from './Person.js';
import { Structure } from './Structure.js';
import { WindHour } from './WindHour.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  MarketEvent: MarketEvent;
  Structure: Structure;
  WindHour: WindHour;
  GustCall: GustCall;
};

export const schema = [Person, AppMarker, MarketEvent, Structure, WindHour, GustCall];
