import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Pencil, Plus, X } from "lucide-react";
import { Suspense, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/PageHeader";
import { RouteError } from "@/components/app/RouteStates";
import { headMeta, tabList, tabTrigger, useWorkforceText } from "@/components/workforce/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useCompanyAccess, type CompanyAccess } from "@/hooks/use-company-access";
import { workforceError, type WorkforceMessages } from "@/lib/i18n/workforce";
import {
  cancelLeave,
  decideLeave,
  deleteLeaveType,
  requestLeave,
  saveLeaveType,
  setLeaveBalance,
  type LeaveBalance,
  type LeaveRequest,
  type LeaveStatus,
  type LeaveType,
} from "@/lib/workforce.functions";
import { leaveQueryOptions } from "@/lib/workforce.queries";
import { usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/_authenticated/_app/leave")({
  head: () => headMeta("Leave", "Submit leave requests, review approvals and manage yearly balances."),
  component: LeavePage,
  errorComponent: RouteError,
});

type LeaveDialog =
  | { kind: "request" }
  | { kind: "type"; leaveType: LeaveType | null }
  | { kind: "balance"; balance: LeaveBalance }
  | { kind: "decision"; request: LeaveRequest; approve: boolean }
  | null;

function LeavePage() {
  const w = useWorkforceText();
  const access = useCompanyAccess();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={w.leave.title} subtitle={w.leave.subtitle} />
      <Suspense fallback={<div className="flex justify-center py-16 text-muted-foreground" role="status"><Loader2 className="size-6 animate-spin" /></div>}>
        <LeaveContent key={access.companyId} access={access} />
      </Suspense>
    </div>
  );
}

function LeaveContent({ access }: { access: CompanyAccess }) {
  const w = useWorkforceText();
  const { lang } = usePreferences();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [dialog, setDialog] = useState<LeaveDialog>(null);
  const [requestStatus, setRequestStatus] = useState<"all" | LeaveStatus>("all");
  const { data } = useSuspenseQuery(leaveQueryOptions(access.companyId, year));
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["leave", access.companyId] });
  const canManage = access.can("leave.manage");
  const canReview = access.can("leave.approve");
  const canViewRequests = access.canAny(["leave.view", "leave.approve"]);
  const canViewBalances = access.canAny(["leave.view", "leave.manage"]);
  const mine = data.requests.filter((request) => request.memberId === access.memberId);
  const activeTypes = data.types.filter((leaveType) => leaveType.isActive);

  const cancel = useMutation({
    mutationFn: useServerFn(cancelLeave),
    onSuccess: async () => { toast.success(w.leave.cancelled); await refresh(); },
    onError: (error) => toast.error(workforceError(error, w)),
  });
  const removeType = useMutation({
    mutationFn: useServerFn(deleteLeaveType),
    onSuccess: async () => { toast.success(w.leave.deleted); await refresh(); },
    onError: (error) => toast.error(workforceError(error, w)),
  });

  const balanceRows = canViewBalances
    ? data.balances
    : data.balances.filter((balance) => balance.memberId === access.memberId);
  const myBalances = balanceRows.filter((balance) => balance.memberId === access.memberId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="leave-year" className="whitespace-nowrap">{w.leave.year}</Label>
          <Select value={String(year)} onValueChange={(value) => setYear(Number(value))}>
            <SelectTrigger id="leave-year" className="w-28" aria-label={w.leave.year}><SelectValue /></SelectTrigger>
            <SelectContent>
              {Array.from({ length: 101 }, (_, index) => 2000 + index).map((optionYear) => (
                <SelectItem key={optionYear} value={String(optionYear)}>{optionYear}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {activeTypes.length > 0 && (
          <Button onClick={() => setDialog({ kind: "request" })}><Plus className="size-4" />{w.leave.request}</Button>
        )}
      </div>

      <Tabs defaultValue="mine" className="space-y-5">
        <TabsList className={tabList}>
          <TabsTrigger value="mine" className={tabTrigger}>{w.leave.tabMine}</TabsTrigger>
          {canViewRequests && <TabsTrigger value="requests" className={tabTrigger}>{w.leave.tabRequests}</TabsTrigger>}
          {canViewBalances && <TabsTrigger value="balances" className={tabTrigger}>{w.leave.tabBalances}</TabsTrigger>}
          {canManage && <TabsTrigger value="types" className={tabTrigger}>{w.leave.tabTypes}</TabsTrigger>}
        </TabsList>

        <TabsContent value="mine" className="mt-0 space-y-5">
          <section className="space-y-3">
            <h2 className="text-base font-semibold">{w.leave.tabBalances}</h2>
            {myBalances.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{w.leave.noBalances}</p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {myBalances.map((balance) => (
                  <li key={`${balance.leaveTypeId}-${balance.memberId}`}>
                    <BalanceCard balance={balance} w={w} lang={lang} onEdit={() => setDialog({ kind: "balance", balance })} canEdit={canManage} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="space-y-3">
            <h2 className="text-base font-semibold">{w.leave.myRequests}</h2>
            {mine.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{w.leave.noRequests}</p>
            ) : (
              <ul className="space-y-3">
                {mine.map((request) => (
                  <li key={request.id}>
                    <RequestCard
                      request={request}
                      w={w}
                      lang={lang}
                      showEmployee={false}
                      canReview={canReview && (request.memberId !== access.memberId || access.isOwner)}
                      canCancel={request.status === "pending" || request.status === "approved"}
                      busy={cancel.isPending}
                      onCancel={() => cancel.mutate({ data: { requestId: request.id } })}
                      onDecide={(approve) => setDialog({ kind: "decision", request, approve })}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
          {activeTypes.length === 0 && <p className="text-sm text-muted-foreground">{w.leave.noActiveTypes}</p>}
        </TabsContent>

        {canViewRequests && (
          <TabsContent value="requests" className="mt-0 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{w.leave.tabRequests}</h2>
              <Select value={requestStatus} onValueChange={(value) => setRequestStatus(value as "all" | LeaveStatus)}>
                <SelectTrigger className="w-36" aria-label={w.leave.tabRequests}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{w.leave.all}</SelectItem>
                  <SelectItem value="pending">{w.leave.statuses.pending}</SelectItem>
                  <SelectItem value="approved">{w.leave.statuses.approved}</SelectItem>
                  <SelectItem value="rejected">{w.leave.statuses.rejected}</SelectItem>
                  <SelectItem value="cancelled">{w.leave.statuses.cancelled}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {data.requests.filter((request) => requestStatus === "all" || request.status === requestStatus).length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{w.leave.noTeamRequests}</p>
            ) : (
              <ul className="space-y-3">
                {data.requests.filter((request) => requestStatus === "all" || request.status === requestStatus).map((request) => (
                  <li key={request.id}>
                    <RequestCard
                      request={request}
                      w={w}
                      lang={lang}
                      showEmployee
                      canReview={canReview && request.status === "pending" && (request.memberId !== access.memberId || access.isOwner)}
                      canCancel={canManage && (request.status === "pending" || request.status === "approved")}
                      busy={cancel.isPending}
                      onCancel={() => cancel.mutate({ data: { requestId: request.id } })}
                      onDecide={(approve) => setDialog({ kind: "decision", request, approve })}
                    />
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        )}

        {canViewBalances && (
          <TabsContent value="balances" className="mt-0">
            {balanceRows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{w.leave.noBalances}</p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {balanceRows.map((balance) => (
                  <li key={`${balance.memberId}-${balance.leaveTypeId}`}>
                    <BalanceCard balance={balance} w={w} lang={lang} onEdit={() => setDialog({ kind: "balance", balance })} canEdit={canManage} />
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        )}

        {canManage && (
          <TabsContent value="types" className="mt-0 space-y-3">
            <Button onClick={() => setDialog({ kind: "type", leaveType: null })}><Plus className="size-4" />{w.leave.addType}</Button>
            {data.types.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{w.leave.noTypes}</p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {data.types.map((leaveType) => (
                  <li key={leaveType.id}>
                    <Card className="shadow-card">
                      <CardContent className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 break-words font-medium">{leaveType.name}</p>
                          <Badge variant="outline" className={leaveType.isActive ? "border-success/30 bg-success/12 text-success" : "border-border bg-muted text-muted-foreground"}>
                            {leaveType.isActive ? w.leave.active : w.leave.inactive}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {leaveType.annualDays === null ? w.leave.unlimited : `${leaveType.annualDays} ${w.leave.days}`}
                          <span className="px-2">·</span>{leaveType.isPaid ? w.leave.paid : w.leave.unpaid}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "type", leaveType })}>
                            <Pencil className="size-4" />{w.common.edit}
                          </Button>
                          <Button size="sm" variant="outline" disabled={removeType.isPending}
                            onClick={() => { if (window.confirm(w.leave.deleteType)) removeType.mutate({ data: { leaveTypeId: leaveType.id } }); }}>
                            <X className="size-4" />{w.common.delete}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        )}
      </Tabs>

      {dialog?.kind === "request" && <RequestDialog companyId={access.companyId} types={activeTypes} onClose={() => setDialog(null)} onSaved={refresh} />}
      {dialog?.kind === "type" && <LeaveTypeDialog companyId={access.companyId} leaveType={dialog.leaveType} onClose={() => setDialog(null)} onSaved={refresh} />}
      {dialog?.kind === "balance" && <BalanceDialog year={year} balance={dialog.balance} onClose={() => setDialog(null)} onSaved={refresh} />}
      {dialog?.kind === "decision" && <DecisionDialog request={dialog.request} approve={dialog.approve} onClose={() => setDialog(null)} onSaved={refresh} />}
    </div>
  );
}

function formatDate(value: string, language: "ar" | "en") {
  return new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
}

function BalanceCard({ balance, w, lang, canEdit, onEdit }: {
  balance: LeaveBalance; w: WorkforceMessages; lang: "ar" | "en"; canEdit: boolean; onEdit: () => void;
}) {
  const remaining = balance.allowanceDays === null
    ? w.leave.unlimited
    : `${Math.max(0, balance.allowanceDays - balance.usedDays - balance.pendingDays)} ${w.leave.days}`;
  return (
    <Card className="shadow-card">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {balance.fullName && <p className="truncate text-sm text-muted-foreground">{balance.fullName}</p>}
            <p className="break-words font-medium">{balance.leaveTypeName}</p>
          </div>
          {canEdit && <Button size="icon" variant="ghost" aria-label={w.leave.editAllowance} title={w.leave.editAllowance} onClick={onEdit}><Pencil className="size-4" /></Button>}
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <div><dt className="text-muted-foreground">{w.leave.allowance}</dt><dd className="font-medium">{balance.allowanceDays === null ? w.leave.unlimited : `${balance.allowanceDays} ${w.leave.days}`}</dd></div>
          <div><dt className="text-muted-foreground">{w.leave.used}</dt><dd className="font-medium">{balance.usedDays} {w.leave.days}</dd></div>
          <div><dt className="text-muted-foreground">{w.leave.pending}</dt><dd className="font-medium">{balance.pendingDays} {w.leave.days}</dd></div>
          <div><dt className="text-muted-foreground">{w.leave.remaining}</dt><dd className="font-medium">{remaining}</dd></div>
        </dl>
      </CardContent>
    </Card>
  );
}

function RequestCard({ request, w, lang, showEmployee, canReview, canCancel, busy, onCancel, onDecide }: {
  request: LeaveRequest; w: WorkforceMessages; lang: "ar" | "en"; showEmployee: boolean;
  canReview: boolean; canCancel: boolean; busy: boolean; onCancel: () => void; onDecide: (approve: boolean) => void;
}) {
  const statusClasses: Record<LeaveStatus, string> = {
    pending: "border-gold/40 bg-gold/15 text-accent-foreground",
    approved: "border-success/30 bg-success/12 text-success",
    rejected: "border-destructive/30 bg-destructive/10 text-destructive",
    cancelled: "border-border bg-muted text-muted-foreground",
  };
  return (
    <Card className="shadow-card">
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            {showEmployee && <p className="truncate text-sm text-muted-foreground">{request.fullName ?? "—"}</p>}
            <p className="break-words font-medium">{request.leaveTypeName} <span className="text-sm font-normal text-muted-foreground">· {request.isPaid ? w.leave.paid : w.leave.unpaid}</span></p>
            <p className="text-sm tabular-nums" dir="ltr">{formatDate(request.startDate, lang)} – {formatDate(request.endDate, lang)}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap text-sm font-medium">{request.days} {w.leave.days}</span>
            <Badge variant="outline" className={statusClasses[request.status]}>{w.leave.statuses[request.status]}</Badge>
          </div>
        </div>
        {request.reason && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{request.reason}</p>}
        {request.decidedByName && <p className="text-xs text-muted-foreground">{w.leave.decidedBy}: {request.decidedByName}</p>}
        {request.decisionNote && <p className="whitespace-pre-wrap break-words border-s-2 border-border ps-3 text-sm text-muted-foreground">{request.decisionNote}</p>}
        {(canReview || canCancel) && (
          <div className="flex flex-wrap gap-2 border-t pt-3">
            {canReview && request.status === "pending" && <>
              <Button size="sm" onClick={() => onDecide(true)}><Check className="size-4" />{w.leave.approve}</Button>
              <Button size="sm" variant="outline" onClick={() => onDecide(false)}><X className="size-4" />{w.leave.reject}</Button>
            </>}
            {canCancel && <Button size="sm" variant="outline" disabled={busy} onClick={onCancel}>{busy ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}{w.leave.cancel}</Button>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RequestDialog({ companyId, types, onClose, onSaved }: {
  companyId: string; types: LeaveType[]; onClose: () => void; onSaved: () => Promise<unknown>;
}) {
  const w = useWorkforceText();
  const [typeId, setTypeId] = useState(types[0]?.id ?? "");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");
  const send = useMutation({
    mutationFn: useServerFn(requestLeave),
    onSuccess: async () => { toast.success(w.leave.sent); await onSaved(); onClose(); },
    onError: (error) => toast.error(workforceError(error, w)),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send.mutate({ data: { companyId, leaveTypeId: typeId, start, end, reason } });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{w.leave.request}</DialogTitle></DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="leave-request-type">{w.leave.type}</Label>
            <Select value={typeId} onValueChange={setTypeId}>
              <SelectTrigger id="leave-request-type"><SelectValue /></SelectTrigger>
              <SelectContent>{types.map((type) => <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="leave-start">{w.leave.from}</Label><Input id="leave-start" type="date" dir="ltr" required value={start} onChange={(event) => setStart(event.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="leave-end">{w.leave.to}</Label><Input id="leave-end" type="date" dir="ltr" min={start || undefined} required value={end} onChange={(event) => setEnd(event.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="leave-reason">{w.leave.reason}</Label><Textarea id="leave-reason" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{w.common.cancel}</Button>
            <Button type="submit" disabled={send.isPending || !typeId || !start || !end || end < start}>
              {send.isPending && <Loader2 className="size-4 animate-spin" />}{w.leave.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function LeaveTypeDialog({ companyId, leaveType, onClose, onSaved }: {
  companyId: string; leaveType: LeaveType | null; onClose: () => void; onSaved: () => Promise<unknown>;
}) {
  const w = useWorkforceText();
  const [name, setName] = useState(leaveType?.name ?? "");
  const [annualDays, setAnnualDays] = useState(leaveType?.annualDays == null ? "" : String(leaveType.annualDays));
  const [isPaid, setIsPaid] = useState(leaveType?.isPaid ?? true);
  const [isActive, setIsActive] = useState(leaveType?.isActive ?? true);
  const save = useMutation({
    mutationFn: useServerFn(saveLeaveType),
    onSuccess: async () => { toast.success(w.leave.saved); await onSaved(); onClose(); },
    onError: (error) => toast.error(workforceError(error, w)),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const allowance = annualDays.trim() === "" ? null : Number(annualDays);
    if (allowance !== null && (!Number.isFinite(allowance) || allowance < 0 || allowance > 366)) return;
    save.mutate({ data: { companyId, leaveTypeId: leaveType?.id ?? null, name, annualDays: allowance, isPaid, isActive } });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{leaveType ? w.leave.editType : w.leave.addType}</DialogTitle></DialogHeader>
          <div className="space-y-1.5"><Label htmlFor="leave-type-name">{w.leave.name}</Label><Input id="leave-type-name" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="leave-annual-days">{w.leave.annualDays}</Label><Input id="leave-annual-days" type="number" min={0} max={366} step="0.5" value={annualDays} onChange={(event) => setAnnualDays(event.target.value)} /></div>
          <label className="flex items-center gap-2 text-sm"><Switch checked={isPaid} onCheckedChange={setIsPaid} />{isPaid ? w.leave.paid : w.leave.unpaid}</label>
          <label className="flex items-center gap-2 text-sm"><Switch checked={isActive} onCheckedChange={setIsActive} />{w.leave.active}</label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{w.common.cancel}</Button>
            <Button type="submit" disabled={save.isPending || name.trim().length === 0 || (annualDays.trim() !== "" && (!Number.isFinite(Number(annualDays)) || Number(annualDays) < 0 || Number(annualDays) > 366))}>
              {save.isPending && <Loader2 className="size-4 animate-spin" />}{w.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BalanceDialog({ year, balance, onClose, onSaved }: {
  year: number; balance: LeaveBalance; onClose: () => void; onSaved: () => Promise<unknown>;
}) {
  const w = useWorkforceText();
  const [allowance, setAllowance] = useState(balance.isCustom && balance.allowanceDays !== null ? String(balance.allowanceDays) : "");
  const save = useMutation({
    mutationFn: useServerFn(setLeaveBalance),
    onSuccess: async () => { toast.success(w.leave.saved); await onSaved(); onClose(); },
    onError: (error) => toast.error(workforceError(error, w)),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const allowanceDays = allowance.trim() === "" ? null : Number(allowance);
    if (allowanceDays !== null && (!Number.isFinite(allowanceDays) || allowanceDays < 0 || allowanceDays > 366)) return;
    save.mutate({ data: { memberId: balance.memberId, leaveTypeId: balance.leaveTypeId, year, allowanceDays } });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{w.leave.editAllowance}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{balance.fullName ? `${balance.fullName} · ` : ""}{balance.leaveTypeName} · {year}</p>
          <div className="space-y-1.5"><Label htmlFor="leave-allowance">{w.leave.allowance}</Label><Input id="leave-allowance" type="number" min={0} max={366} step="0.5" value={allowance} onChange={(event) => setAllowance(event.target.value)} /></div>
          <p className="text-xs text-muted-foreground">{w.leave.allowanceHint}</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{w.common.cancel}</Button>
            <Button type="submit" disabled={save.isPending || (allowance.trim() !== "" && (!Number.isFinite(Number(allowance)) || Number(allowance) < 0 || Number(allowance) > 366))}>
              {save.isPending && <Loader2 className="size-4 animate-spin" />}{w.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DecisionDialog({ request, approve, onClose, onSaved }: {
  request: LeaveRequest; approve: boolean; onClose: () => void; onSaved: () => Promise<unknown>;
}) {
  const w = useWorkforceText();
  const [note, setNote] = useState("");
  const decide = useMutation({
    mutationFn: useServerFn(decideLeave),
    onSuccess: async () => { toast.success(w.leave.decided); await onSaved(); onClose(); },
    onError: (error) => toast.error(workforceError(error, w)),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    decide.mutate({ data: { requestId: request.id, approve, note } });
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{approve ? w.leave.approve : w.leave.reject}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{request.fullName ?? "—"} · {request.leaveTypeName} · {request.days} {w.leave.days}</p>
          <div className="space-y-1.5"><Label htmlFor="leave-decision-note">{w.leave.note}</Label><Textarea id="leave-decision-note" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{w.common.cancel}</Button>
            <Button type="submit" variant={approve ? "default" : "destructive"} disabled={decide.isPending}>
              {decide.isPending && <Loader2 className="size-4 animate-spin" />}{approve ? w.leave.approve : w.leave.reject}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}