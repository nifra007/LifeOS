"use client";
import { useMemo, useRef, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import deLocale from "@fullcalendar/core/locales/de";
import type { DatesSetArg, EventClickArg, EventDropArg, EventInput } from "@fullcalendar/core";
import type { DateClickArg, EventResizeDoneArg } from "@fullcalendar/interaction";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, RepeatIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEvents } from "@/hooks/use-events";
import { api } from "@/lib/client";
import type { CalendarEvent } from "@/lib/types";
import { EventDialog, type EventDraft } from "./event-dialog";

type View = "timeGridDay" | "timeGridWeek" | "dayGridMonth";

export default function CalendarView({ initialDate }: { initialDate?: string }) {
  const ref = useRef<FullCalendar>(null);
  const [range, setRange] = useState<{ start: Date; end: Date } | null>(null);
  const [title, setTitle] = useState("");
  const [view, setView] = useState<View>(() => (typeof window !== "undefined" && window.innerWidth < 640 ? "timeGridDay" : "timeGridWeek"));
  const [dialog, setDialog] = useState<{ open: boolean; event: CalendarEvent | null; draft: EventDraft | null }>({ open: false, event: null, draft: null });
  const { occurrences, data, mutate } = useEvents(range?.start ?? null, range?.end ?? null);

  const events: EventInput[] = useMemo(
    () =>
      occurrences.map((o) => ({
        id: o.key,
        title: o.event.title,
        start: o.start,
        end: o.end,
        allDay: o.event.allDay,
        backgroundColor: o.event.color,
        borderColor: o.event.color,
        startEditable: o.event.recurrence === "NONE",
        durationEditable: o.event.recurrence === "NONE",
        extendedProps: { eventId: o.event.id, recurring: o.event.recurrence !== "NONE", category: o.event.category },
      })),
    [occurrences],
  );

  const api$ = () => ref.current?.getApi();
  const onDatesSet = (arg: DatesSetArg) => {
    setRange({ start: arg.start, end: arg.end });
    setTitle(arg.view.title);
  };
  const changeView = (v: View) => {
    setView(v);
    api$()?.changeView(v);
  };
  const openNew = (draft: EventDraft) => setDialog({ open: true, event: null, draft });
  const onDateClick = (arg: DateClickArg) => {
    const end = new Date(arg.date.getTime() + (arg.allDay ? 86_400_000 : 3600_000));
    if (arg.view.type === "dayGridMonth") {
      const s = new Date(arg.date);
      s.setHours(9);
      return openNew({ start: s, end: new Date(s.getTime() + 3600_000), allDay: false });
    }
    openNew({ start: arg.date, end, allDay: arg.allDay });
  };
  const onEventClick = (arg: EventClickArg) => {
    const ev = data?.find((e) => e.id === arg.event.extendedProps.eventId);
    if (ev) setDialog({ open: true, event: ev, draft: null });
  };
  const persistMove = async (arg: EventDropArg | EventResizeDoneArg) => {
    const { start, end, allDay } = arg.event;
    if (!start) return;
    try {
      await api.patch(`/api/events/${arg.event.extendedProps.eventId}`, {
        start: start.toISOString(),
        end: (end ?? new Date(start.getTime() + (allDay ? 86_400_000 : 3600_000))).toISOString(),
        allDay,
      });
      mutate();
    } catch {
      arg.revert();
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={() => api$()?.prev()} aria-label="Zurück">
            <ChevronLeftIcon />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => api$()?.next()} aria-label="Weiter">
            <ChevronRightIcon />
          </Button>
          <Button variant="outline" size="sm" onClick={() => api$()?.today()}>
            Heute
          </Button>
          <h2 className="ml-2 text-lg font-semibold tracking-tight">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <Tabs value={view} onValueChange={(v) => changeView(v as View)}>
            <TabsList>
              <TabsTrigger value="timeGridDay">Tag</TabsTrigger>
              <TabsTrigger value="timeGridWeek">Woche</TabsTrigger>
              <TabsTrigger value="dayGridMonth">Monat</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button
            size="sm"
            onClick={() => {
              const s = new Date();
              s.setMinutes(0, 0, 0);
              s.setHours(s.getHours() + 1);
              openNew({ start: s, end: new Date(s.getTime() + 3600_000), allDay: false });
            }}
          >
            <PlusIcon /> Termin
          </Button>
        </div>
      </div>
      <Card className="p-2 sm:p-3">
        <FullCalendar
          ref={ref}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView={view}
          initialDate={initialDate}
          locale={deLocale}
          firstDay={1}
          headerToolbar={false}
          height="auto"
          expandRows
          nowIndicator
          selectable
          selectMirror
          editable
          dayMaxEvents={4}
          slotMinTime="05:00:00"
          slotMaxTime="24:00:00"
          scrollTime="07:00:00"
          allDayText="ganztg."
          eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
          slotLabelFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
          events={events}
          datesSet={onDatesSet}
          dateClick={onDateClick}
          select={(arg) => {
            if (arg.end.getTime() - arg.start.getTime() <= (arg.allDay ? 86_400_000 : 1_800_000)) return;
            openNew({ start: arg.start, end: arg.end, allDay: arg.allDay });
          }}
          eventClick={onEventClick}
          eventDrop={persistMove}
          eventResize={persistMove}
          eventContent={(arg) => (
            <div className="flex min-w-0 items-center gap-1 overflow-hidden text-[12px] leading-tight">
              {arg.event.extendedProps.recurring && <RepeatIcon className="size-3 shrink-0 opacity-80" />}
              {arg.timeText && !arg.event.allDay && <span className="shrink-0 opacity-80">{arg.timeText}</span>}
              <span className="truncate font-medium">{arg.event.title}</span>
            </div>
          )}
        />
      </Card>
      <EventDialog
        open={dialog.open}
        onOpenChange={(o) => setDialog({ ...dialog, open: o })}
        event={dialog.event}
        draft={dialog.draft}
        onSaved={() => mutate()}
      />
    </>
  );
}
