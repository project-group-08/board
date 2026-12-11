"use client";

import { useRecordActivity } from "../../model/activity";

export function ActivityRecorder() {
  useRecordActivity();
  return null;
}
