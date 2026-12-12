// The InveX catalog: every component implementation, registered under CATALOG_ID.
import { Catalog } from "@a2ui/web_core";
import type { ReactComponentImplementation } from "@a2ui/react";
import { CATALOG_ID, PROTOCOL_VERSION } from "@/lib/catalog";
import { Button } from "./Button";
import { Card } from "./Card";
import { Chart } from "./Chart";
import { Column } from "./Column";
import { HoldingsTable } from "./HoldingsTable";
import { IndexTile } from "./IndexTile";
import { InsightList } from "./InsightList";
import { Legend } from "./Legend";
import { Loader } from "./Loader";
import { Row } from "./Row";
import { Select } from "./Select";
import { Show } from "./Show";
import { SourceLinks } from "./SourceLinks";
import { Sparkline } from "./Sparkline";
import { StatTile } from "./StatTile";
import { Text } from "./Text";
import { TextField } from "./TextField";
import { ViewSwitch } from "./ViewSwitch";
import { WatchCard } from "./WatchCard";

export const invexCatalog = new Catalog<ReactComponentImplementation>(CATALOG_ID, PROTOCOL_VERSION, [
  Row, Column, Card, Text, Show, TextField, Select, Button, Loader, ViewSwitch,
  Sparkline, IndexTile, WatchCard, StatTile, Chart, Legend, HoldingsTable,
  SourceLinks, InsightList,
]);
