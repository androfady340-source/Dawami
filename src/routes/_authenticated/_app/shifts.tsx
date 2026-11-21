import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Suspense, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/PageHeader";
import { RouteError } from "@/components/app/RouteStates";
import { headMeta, tabList, tabTrigger, useWorkforceText } from "@/components/workforce/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCompanyAccess, type CompanyAccess } from "@/hooks/use-company-access";
import { workforceError, type WorkforceMessages } from "@/lib/i18n/workforce";
import { assignShift, deleteShift, saveShift, type Shift } from "@/lib/workforce.functions";
import { shiftsQueryOptions } from "@/lib/workforce.queries";

export const Route = createFileRoute("/_authenticated/_app/shifts")({
  head: () => headMeta("Shifts", "Company shifts, work days and employee shift assignments."),
  component: ShiftsPage,
  errorComponent: RouteError,
});

function ShiftsPage() {
  const w = useWorkforceText();
  const access = useCompanyAccess();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={w.shifts.title} subtitle={w.shifts.subtitle} />
      <Suspense fallback={<div className="flex justify-center py-16 text-muted-foreground"><Loader2 className="size-6 animate-spin" /></div>}>
        <ShiftsContent key={access.companyId} access={access} />
      </Suspense>
    </div>
  );
}

function days(list: number[], w: WorkforceMessages) {
  return list.map((d) => w.weekdays[d]).join(w.weekdays[0] === "Sun" ? ", " : "، ");
}

function ShiftsContent({ access }: { access: CompanyAccess }) {
  const w = useWorkforceText();
  const { data } = useSuspenseQuery(shiftsQueryOptions(access.companyId));
  const canManage = access.can("shifts.manage");
  const canViewAll = access.can("shifts.view") || canManage;
  const [editing, setEditing] = useState<Shift | "new" | null>(null);
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["shifts", access.companyId] });
  const del = useMutation({
    mutationFn: useServerFn(deleteShift),
    onSuccess: async () => { toast.success(w.shifts.deleted); await refresh(); },
    onError: (e) => toast.error(workforceError(e, w)),
  });
  const assign = useMutation({
    mutationFn: useServerFn(assignShift),
    onSuccess: async () => { toast.success(w.shifts.assigned); await refresh(); },
    onError: (e) => toast.error(workforceError(e, w)),
  });
  const mine = data.roster.find((r) => r.memberId === access.memberId);
  const myShift = data.shifts.find((s) => s.id === mine?.shiftId);

  return (
    <div className="space-y-5">
      <Card className="shadow-card">
        <CardContent className="flex items-center gap-3 p-4">
          <Clock className="size-5 text-primary" />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{w.shifts.myShift}</p>
            <p className="font-medium">
              {myShift ? <>{myShift.name} · <span className="tabular-nums" dir="ltr">{myShift.startTime}–{myShift.endTime}</span> · {days(myShift.workDays, w)}</> : w.shifts.noShift}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="shifts" className="space-y-5">
        <TabsList className={tabList}>
          <TabsTrigger value="shifts" className={tabTrigger}>{w.shifts.tabShifts}</TabsTrigger>
          {canViewAll && <TabsTrigger value="roster" className={tabTrigger}>{w.shifts.tabRoster}</TabsTrigger>}
        </TabsList>

        <TabsContent value="shifts" className="mt-0 space-y-3">
          {canManage && (
            <Button onClick={() => setEditing("new")}><Plus className="size-4" />{w.shifts.add}</Button>
          )}
          {data.shifts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{w.shifts.none}</p>
          ) : (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {data.shifts.map((s) => (
                <li key={s.id}>
                  <Card className="shadow-card">
                    <CardContent className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 break-words font-medium">{s.name}</p>
                        <Badge variant={s.isActive ? "secondary" : "outline"}>{s.isActive ? w.shifts.active : w.shifts.inactive}</Badge>
                      </div>
                      <p className="text-sm tabular-nums" dir="ltr">
                        {s.startTime} – {s.endTime}{s.endTime <= s.startTime ? ` (${w.shifts.overnight})` : ""}
                      </p>
                      <p className="text-sm text-muted-foreground">{days(s.workDays, w)}</p>
                      <p className="text-xs text-muted-foreground">{w.shifts.grace}: {s.graceMinutes}</p>
                      {canManage && (
                        <div className="flex gap-2 pt-1">
                          <Button size="sm" variant="outline" onClick={() => setEditing(s)}><Pencil className="size-4" />{w.common.edit}</Button>
                          <Button size="sm" variant="outline" disabled={del.isPending}
                            onClick={() => { if (window.confirm(w.shifts.deleteTitle)) del.mutate({ data: { shiftId: s.id } }); }}>
                            <Trash2 className="size-4" />{w.common.delete}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        {canViewAll && (
          <TabsContent value="roster" className="mt-0">
            <Card className="shadow-card">
              <CardContent className="divide-y p-0">
                {data.roster.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">{w.shifts.rosterEmpty}</p>}
                {data.roster.map((r) => (
                  <div key={r.memberId} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{r.fullName ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{r.jobTitleName ?? ""}</p>
                    </div>
                    {canManage ? (
                      <Select value={r.shiftId ?? "none"} disabled={assign.isPending}
                        onValueChange={(v) => assign.mutate({ data: { companyId: access.companyId, memberIds: [r.memberId], shiftId: v === "none" ? null : v } })}>
                        <SelectTrigger className="w-full sm:w-56" aria-label={w.shifts.shift}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{w.shifts.noShift}</SelectItem>
                          {data.shifts.filter((s) => s.isActive || s.id === r.shiftId).map((s) => (
                            <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-sm">{r.shiftName ?? w.shifts.noShift}</span>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {editing && (
        <ShiftDialog companyId={access.companyId} shift={editing === "new" ? null : editing}
          onClose={() => setEditing(null)} onSaved={refresh} />
      )}
    </div>
  );
}

function ShiftDialog({ companyId, shift, onClose, onSaved }: {
  companyId: string; shift: Shift | null; onClose: () => void; onSaved: () => Promise<unknown>;
}) {
  const w = useWorkforceText();
  const [name, setName] = useState(shift?.name ?? "");
  const [start, setStart] = useState(shift?.startTime ?? "09:00");
  const [end, setEnd] = useState(shift?.endTime ?? "17:00");
  const [grace, setGrace] = useState(String(shift?.graceMinutes ?? 15));
  const [workDays, setWorkDays] = useState<number[]>(shift?.workDays ?? [0, 1, 2, 3, 4]);
  const [active, setActive] = useState(shift?.isActive ?? true);
  const save = useMutation({
    mutationFn: useServerFn(saveShift),
    onSuccess: async () => { toast.success(w.shifts.saved); await onSaved(); onClose(); },
    onError: (e) => toast.error(workforceError(e, w)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ data: { companyId, shiftId: shift?.id ?? null, name, startTime: start, endTime: end,
      workDays: [...workDays].sort(), graceMinutes: Math.max(0, Math.min(240, Number(grace) || 0)), isActive: active } });
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{shift ? w.shifts.edit : w.shifts.add}</DialogTitle></DialogHeader>
          <div className="space-y-1.5"><Label htmlFor="sh-name">{w.shifts.name}</Label>
            <Input id="sh-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label htmlFor="sh-start">{w.shifts.start}</Label>
              <Input id="sh-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} required /></div>
            <div className="space-y-1.5"><Label htmlFor="sh-end">{w.shifts.end}</Label>
              <Input id="sh-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="sh-grace">{w.shifts.grace}</Label>
            <Input id="sh-grace" type="number" min={0} max={240} value={grace} onChange={(e) => setGrace(e.target.value)} /></div>
          <fieldset className="space-y-2"><legend className="text-sm font-medium">{w.shifts.days}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {w.weekdays.map((label, d) => (
                <label key={d} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={workDays.includes(d)}
                    onCheckedChange={(v) => setWorkDays((cur) => v === true ? [...new Set([...cur, d])] : cur.filter((x) => x !== d))} />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm"><Switch checked={active} onCheckedChange={setActive} />{w.shifts.active}</label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{w.common.cancel}</Button>
            <Button type="submit" disabled={save.isPending || workDays.length === 0 || !name.trim()}>
              {save.isPending && <Loader2 className="size-4 animate-spin" />}{w.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
