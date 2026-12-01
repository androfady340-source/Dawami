import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  Loader2,
  Pencil,
  Plus,
  Settings2,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { RouteError } from "@/components/app/RouteStates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { usePersistedPreferences } from "@/hooks/use-persisted-preferences";
import { useSignOut } from "@/hooks/use-sign-out";
import { subscriptionText } from "@/lib/i18n/subscriptions";
import { headMeta } from "@/components/workforce/shared";
import {
  deleteSubscriptionPlan,
  getPlatformOwnerDashboard,
  reviewSubscriptionPayment,
  saveSubscriptionPlan,
  setInstapayAddress,
  updatePlatformSettings,
} from "@/lib/platform-owner.functions";
import { platformOwnerDashboardQueryOptions } from "@/lib/platform-owner.queries";
import { usePreferences } from "@/lib/preferences";
import type { Database } from "@/integrations/supabase/types";

type PlanRow = Database["public"]["Tables"]["subscription_plans"]["Row"];
type CompanyRow = Database["public"]["Functions"]["platform_list_companies"]["Returns"][number];
type PaymentRow = Database["public"]["Functions"]["platform_list_payments"]["Returns"][number];

export const Route = createFileRoute("/_authenticated/platform-owner")({
  loader: ({ context }) => context.queryClient.ensureQueryData(platformOwnerDashboardQueryOptions()),
  head: () => headMeta("Platform subscriptions", "Manage DAWAMI plans, payments and InstaPay settings."),
  component: PlatformOwnerPage,
  errorComponent: RouteError,
});

function PlatformOwnerPage() {
  const { data } = useSuspenseQuery(platformOwnerDashboardQueryOptions());
  const { lang, t } = usePreferences();
  const text = subscriptionText(lang).owner;
  const { setLang, setTheme } = usePersistedPreferences();
  const signOut = useSignOut();
  const activePlans = data.plans.filter((plan) => plan.is_active).length;
  const pendingPayments = data.payments.filter((payment) => payment.status === "pending").length;

  return (
    <div className="min-h-screen bg-background">
      <header className="flex min-h-16 items-center justify-between gap-3 border-b px-4 py-3 md:px-8">
        <Logo />
        <div className="flex items-center gap-1">
          <LanguageSwitcher onChange={setLang} />
          <ThemeSwitcher onChange={setTheme} />
          <Button variant="ghost" size="sm" onClick={() => void signOut()}>
            {t.common.signOut}
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl space-y-7 px-4 py-7 md:px-8 md:py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
              <ShieldCheck className="size-4" />
              <span>{t.roles.platform_owner}</span>
            </div>
            <h1 className="text-2xl font-semibold md:text-3xl">{text.title}</h1>
            <p className="text-sm text-muted-foreground">{text.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="secondary" className="gap-1.5 px-3 py-1.5">
              <Building2 className="size-3.5" />{data.companies.length} · {text.companies}
            </Badge>
            <Badge variant="secondary" className="gap-1.5 px-3 py-1.5">
              <CreditCard className="size-3.5" />{activePlans} · {text.activeLabel}
            </Badge>
            <Badge variant={pendingPayments ? "default" : "outline"} className="gap-1.5 px-3 py-1.5">
              {pendingPayments} · {text.pendingPayments}
            </Badge>
          </div>
        </div>

        <Tabs defaultValue="plans" className="space-y-5">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:flex sm:w-auto">
            <TabsTrigger value="plans">{text.plans}</TabsTrigger>
            <TabsTrigger value="payments">{text.payments}</TabsTrigger>
            <TabsTrigger value="companies">{text.companies}</TabsTrigger>
            <TabsTrigger value="settings">{text.settings}</TabsTrigger>
          </TabsList>
          <TabsContent value="plans" className="mt-0">
            <PlanManagement plans={data.plans} />
          </TabsContent>
          <TabsContent value="payments" className="mt-0">
            <PaymentManagement payments={data.payments} />
          </TabsContent>
          <TabsContent value="companies" className="mt-0">
            <CompanyManagement companies={data.companies} />
          </TabsContent>
          <TabsContent value="settings" className="mt-0">
            <PlatformSettings key={JSON.stringify(data.settings)} settings={data.settings} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function PlanManagement({ plans }: { plans: PlanRow[] }) {
  const { lang } = usePreferences();
  const text = subscriptionText(lang).owner;
  const [editing, setEditing] = useState<PlanRow | null | "new">(null);
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["platform-owner-dashboard"] });
  const remove = useMutation({
    mutationFn: useServerFn(deleteSubscriptionPlan),
    onSuccess: async () => { toast.success(text.planDeleted); await refresh(); },
    onError: (error) => toast.error(error instanceof Error && error.message === "PLAN_IN_USE" ? text.planInUse : text.error),
  });

  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing("new")}><Plus />{text.addPlan}</Button>
      {plans.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{text.noPlans}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => {
            const title = lang === "ar" ? plan.name_ar : plan.name_en;
            const description = lang === "ar" ? plan.description_ar : plan.description_en;
            return (
              <li key={plan.id}>
                <Card className="h-full rounded-lg shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="break-words font-semibold">{title}</h2>
                        <p className="mt-1 break-words text-sm text-muted-foreground">{description || "—"}</p>
                      </div>
                      <Badge variant={plan.is_active ? "secondary" : "outline"}>
                        {plan.is_active ? text.activeLabel : text.inactiveLabel}
                      </Badge>
                    </div>
                    <p className="text-xl font-semibold tabular-nums" dir="ltr">
                      {formatMoney(plan.price, plan.currency, lang)}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      <span>{plan.duration_days} {subscriptionText(lang).billing.days}</span>
                      <span>{plan.max_employees === null ? text.unlimited : `${plan.max_employees} ${subscriptionText(lang).billing.employees}`}</span>
                      <span>{text.sortOrder}: {plan.sort_order}</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button variant="outline" size="sm" onClick={() => setEditing(plan)}>
                        <Pencil />{text.editPlan}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={remove.isPending}
                        onClick={() => {
                          if (window.confirm(text.deletePlan)) remove.mutate({ data: { planId: plan.id } });
                        }}
                      >
                        {remove.isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
                        {text.deletePlan}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      {editing !== null && (
        <PlanDialog plan={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />
      )}
    </div>
  );
}

function PlanDialog({ plan, onClose, onSaved }: { plan: PlanRow | null; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const { lang } = usePreferences();
  const text = subscriptionText(lang).owner;
  const [nameEn, setNameEn] = useState(plan?.name_en ?? "");
  const [nameAr, setNameAr] = useState(plan?.name_ar ?? "");
  const [descriptionEn, setDescriptionEn] = useState(plan?.description_en ?? "");
  const [descriptionAr, setDescriptionAr] = useState(plan?.description_ar ?? "");
  const [price, setPrice] = useState(String(plan?.price ?? ""));
  const [currency, setCurrency] = useState(plan?.currency ?? "EGP");
  const [durationDays, setDurationDays] = useState(String(plan?.duration_days ?? 30));
  const [maxEmployees, setMaxEmployees] = useState(plan?.max_employees == null ? "" : String(plan.max_employees));
  const [sortOrder, setSortOrder] = useState(String(plan?.sort_order ?? 0));
  const [isActive, setIsActive] = useState(plan?.is_active ?? true);
  const save = useMutation({
    mutationFn: useServerFn(saveSubscriptionPlan),
    onSuccess: async () => { toast.success(text.planSaved); await onSaved(); onClose(); },
    onError: () => toast.error(text.error),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate({ data: {
      planId: plan?.id ?? null,
      nameEn,
      nameAr,
      descriptionEn,
      descriptionAr,
      price: Number(price),
      currency: currency.trim().toUpperCase(),
      durationDays: Number(durationDays),
      maxEmployees: maxEmployees === "" ? null : Number(maxEmployees),
      isActive,
      sortOrder: Number(sortOrder),
    } });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader><DialogTitle>{plan ? text.editPlan : text.addPlan}</DialogTitle></DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={text.nameEn} id="plan-name-en"><Input id="plan-name-en" value={nameEn} onChange={(e) => setNameEn(e.target.value)} minLength={2} maxLength={60} required /></Field>
            <Field label={text.nameAr} id="plan-name-ar"><Input id="plan-name-ar" value={nameAr} onChange={(e) => setNameAr(e.target.value)} minLength={2} maxLength={60} required dir="rtl" /></Field>
            <Field label={text.descriptionEn} id="plan-description-en"><Textarea id="plan-description-en" value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} maxLength={500} /></Field>
            <Field label={text.descriptionAr} id="plan-description-ar"><Textarea id="plan-description-ar" value={descriptionAr} onChange={(e) => setDescriptionAr(e.target.value)} maxLength={500} dir="rtl" /></Field>
            <Field label={text.price} id="plan-price"><Input id="plan-price" type="number" min="0" max="10000000" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} required /></Field>
            <Field label={text.currency} id="plan-currency"><Input id="plan-currency" value={currency} onChange={(e) => setCurrency(e.target.value)} minLength={3} maxLength={3} pattern="[A-Za-z]{3}" required dir="ltr" /></Field>
            <Field label={text.duration} id="plan-duration"><Input id="plan-duration" type="number" min="1" max="3660" value={durationDays} onChange={(e) => setDurationDays(e.target.value)} required /></Field>
            <Field label={text.employeeLimit} id="plan-employees"><Input id="plan-employees" type="number" min="1" max="100000" value={maxEmployees} onChange={(e) => setMaxEmployees(e.target.value)} /></Field>
            <Field label={text.sortOrder} id="plan-order"><Input id="plan-order" type="number" min="0" max="100000" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} required /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isActive} onCheckedChange={(checked) => setIsActive(checked === true)} />
            {text.active}
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{text.cancel}</Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}{text.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PlatformSettings({ settings }: { settings: { trialDays: number; trialMaxEmployees: number; paymentInstructionsAr: string; paymentInstructionsEn: string; instapayAddress: string } }) {
  const { lang } = usePreferences();
  const text = subscriptionText(lang).owner;
  const [address, setAddress] = useState(settings.instapayAddress);
  const [trialDays, setTrialDays] = useState(String(settings.trialDays));
  const [trialMaxEmployees, setTrialMaxEmployees] = useState(String(settings.trialMaxEmployees));
  const [instructionsAr, setInstructionsAr] = useState(settings.paymentInstructionsAr);
  const [instructionsEn, setInstructionsEn] = useState(settings.paymentInstructionsEn);
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["platform-owner-dashboard"] });
  const addressMutation = useMutation({
    mutationFn: useServerFn(setInstapayAddress),
    onSuccess: async () => { toast.success(text.addressSaved); await refresh(); },
    onError: () => toast.error(text.error),
  });
  const settingsMutation = useMutation({
    mutationFn: useServerFn(updatePlatformSettings),
    onSuccess: async () => { toast.success(text.settingsSaved); await refresh(); },
    onError: () => toast.error(text.error),
  });
  const saveAddress = (event: FormEvent) => {
    event.preventDefault();
    addressMutation.mutate({ data: { address } });
  };
  const saveSettings = (event: FormEvent) => {
    event.preventDefault();
    settingsMutation.mutate({ data: {
      trialDays: Number(trialDays),
      trialMaxEmployees: Number(trialMaxEmployees),
      instructionsAr,
      instructionsEn,
    } });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="rounded-lg shadow-sm">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2"><CreditCard className="size-5 text-primary" /><h2 className="font-semibold">{text.address}</h2></div>
          <form onSubmit={saveAddress} className="space-y-3">
            <Field label={text.address} id="instapay-address">
              <Input id="instapay-address" value={address} onChange={(e) => setAddress(e.target.value)} minLength={3} maxLength={80} pattern="[A-Za-z0-9@._+-]{3,80}" required dir="ltr" />
            </Field>
            <Button type="submit" disabled={addressMutation.isPending || !address.trim()}>
              {addressMutation.isPending && <Loader2 className="animate-spin" />}{text.saveAddress}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card className="rounded-lg shadow-sm lg:row-span-2">
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-2"><Settings2 className="size-5 text-primary" /><h2 className="font-semibold">{text.settings}</h2></div>
          <form onSubmit={saveSettings} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={text.trialDays} id="trial-days"><Input id="trial-days" type="number" min="0" max="365" value={trialDays} onChange={(e) => setTrialDays(e.target.value)} required /></Field>
              <Field label={text.trialMaxEmployees} id="trial-members"><Input id="trial-members" type="number" min="1" max="100000" value={trialMaxEmployees} onChange={(e) => setTrialMaxEmployees(e.target.value)} required /></Field>
            </div>
            <Field label={text.instructionsAr} id="instructions-ar"><Textarea id="instructions-ar" value={instructionsAr} onChange={(e) => setInstructionsAr(e.target.value)} maxLength={4000} dir="rtl" /></Field>
            <Field label={text.instructionsEn} id="instructions-en"><Textarea id="instructions-en" value={instructionsEn} onChange={(e) => setInstructionsEn(e.target.value)} maxLength={4000} /></Field>
            <Button type="submit" disabled={settingsMutation.isPending}>
              {settingsMutation.isPending && <Loader2 className="animate-spin" />}{text.save}
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card className="rounded-lg border-primary/30 bg-primary/5 shadow-none">
        <CardContent className="space-y-2 p-5">
          <p className="text-sm text-muted-foreground">{text.address}</p>
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-2xl tabular-nums" dir="ltr">{settings.instapayAddress}</strong>
            <Badge variant="secondary"><Check className="me-1 size-3" />InstaPay</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CompanyManagement({ companies }: { companies: CompanyRow[] }) {
  const { lang } = usePreferences();
  const text = subscriptionText(lang).owner;
  if (companies.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">{text.noCompanies}</p>;
  return (
    <ul className="space-y-3">
      {companies.map((company) => (
        <li key={company.company_id}>
          <Card className="rounded-lg shadow-sm">
            <CardContent className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <h2 className="break-words font-semibold">{company.name}</h2>
                <p className="break-all text-sm text-muted-foreground">{company.owner_name || company.owner_email || "—"}</p>
                {company.owner_email && company.owner_name && <p className="break-all text-xs text-muted-foreground">{company.owner_email}</p>}
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-muted-foreground">{text.members}</span><span>{company.active_members}{company.employee_limit ? ` / ${company.employee_limit}` : ""}</span>
                <span className="text-muted-foreground">{text.plan}</span><span className="truncate">{lang === "ar" ? company.plan_name_ar || company.plan_name_en : company.plan_name_en || company.plan_name_ar || "—"}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <Badge variant={company.state === "active" ? "secondary" : "outline"}>{statusText(company.state, text)}</Badge>
                {company.period_end && <span className="text-xs text-muted-foreground">{text.periodEnd}: {formatDate(company.period_end, lang)}</span>}
              </div>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function PaymentManagement({ payments }: { payments: PaymentRow[] }) {
  const { lang } = usePreferences();
  const text = subscriptionText(lang).owner;
  const queryClient = useQueryClient();
  const review = useMutation({
    mutationFn: useServerFn(reviewSubscriptionPayment),
    onSuccess: async () => { toast.success(text.reviewed); await queryClient.invalidateQueries({ queryKey: ["platform-owner-dashboard"] }); },
    onError: () => toast.error(text.error),
  });
  if (payments.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">{text.noPayments}</p>;
  return (
    <ul className="space-y-3">
      {payments.map((payment) => (
        <PaymentReviewRow key={payment.id} payment={payment} text={text} lang={lang} disabled={review.isPending}
          onReview={(approve, note) => review.mutate({ data: { paymentId: payment.id, approve, note } })} />
      ))}
    </ul>
  );
}

function PaymentReviewRow({ payment, text, lang, disabled, onReview }: { payment: PaymentRow; text: ReturnType<typeof subscriptionText>["owner"]; lang: "ar" | "en"; disabled: boolean; onReview: (approve: boolean, note: string) => void }) {
  const [note, setNote] = useState("");
  const pending = payment.status === "pending";
  return (
    <li>
      <Card className="rounded-lg shadow-sm">
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">{payment.company_name}</h2>
                <Badge variant={pending ? "default" : payment.status === "approved" ? "secondary" : "outline"}>{statusText(payment.status, text)}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{text.plan}: {lang === "ar" ? payment.plan_name_ar || payment.plan_name_en : payment.plan_name_en || payment.plan_name_ar}</p>
              <p className="break-all text-sm">{payment.submitted_by_name || payment.submitted_by_email || "—"}{payment.submitted_by_name && payment.submitted_by_email ? ` · ${payment.submitted_by_email}` : ""}</p>
            </div>
            <div className="shrink-0 text-start sm:text-end">
              <p className="text-lg font-semibold tabular-nums" dir="ltr">{formatMoney(payment.amount, payment.currency, lang)}</p>
              <p className="text-xs text-muted-foreground">{text.paidOn}: {formatDate(payment.paid_on, lang)}</p>
            </div>
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <p><span className="text-muted-foreground">{text.reference}: </span><b dir="ltr">{payment.reference}</b></p>
            <p><span className="text-muted-foreground">{text.periods}: </span>{payment.periods}</p>
            <p><span className="text-muted-foreground">{text.company}: </span>{payment.company_name}</p>
          </div>
          {payment.note && <p className="rounded-md bg-muted/60 p-3 text-sm">{text.note}: {payment.note}</p>}
          {payment.review_note && <p className="rounded-md bg-muted/60 p-3 text-sm">{text.reviewNote}: {payment.review_note}</p>}
          {pending && (
            <div className="flex flex-col gap-3 border-t pt-3 sm:flex-row sm:items-end">
              <Field label={text.reviewNote} id={`review-${payment.id}`} className="min-w-0 flex-1">
                <Input id={`review-${payment.id}`} value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button disabled={disabled} onClick={() => onReview(true, note)}><Check />{text.approve}</Button>
                <Button variant="destructive" disabled={disabled} onClick={() => onReview(false, note)}><X />{text.reject}</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  );
}

function Field({ label, id, children, className = "" }: { label: string; id: string; children: React.ReactNode; className?: string }) {
  return <div className={`space-y-1.5 ${className}`}><Label htmlFor={id}>{label}</Label>{children}</div>;
}

function formatMoney(amount: number, currency: string, lang: "ar" | "en") {
  return new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-EG", { style: "currency", currency }).format(amount);
}

function formatDate(value: string, lang: "ar" | "en") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-EG", { dateStyle: "medium" }).format(date);
}

function statusText(status: string, text: ReturnType<typeof subscriptionText>["owner"]) {
  switch (status) {
    case "active": return text.activeLabel;
    case "trial": return text.trial;
    case "expired": return text.expired;
    case "suspended": return text.suspended;
    case "pending": return text.pending;
    case "approved": return text.approved;
    case "rejected": return text.rejected;
    default: return status;
  }
}