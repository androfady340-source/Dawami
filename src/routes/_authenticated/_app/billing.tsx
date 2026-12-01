import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, CreditCard, Loader2 } from "lucide-react";
import { Suspense, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/PageHeader";
import { NoAccess, RouteError } from "@/components/app/RouteStates";
import { headMeta } from "@/components/workforce/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCompanyAccess } from "@/hooks/use-company-access";
import { subscriptionText } from "@/lib/i18n/subscriptions";
import { submitCompanySubscriptionPayment } from "@/lib/billing.functions";
import { companyBillingQueryOptions } from "@/lib/billing.queries";
import { usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/_authenticated/_app/billing")({
  head: () => headMeta("Company subscription", "Choose a DAWAMI subscription and submit InstaPay transfer details."),
  component: CompanyBillingPage,
  errorComponent: RouteError,
});

function CompanyBillingPage() {
  const access = useCompanyAccess();
  const { lang } = usePreferences();
  const text = subscriptionText(lang).billing;
  if (!access.isOwner) return <NoAccess message={text.forbidden} />;
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={text.title} subtitle={text.subtitle} />
      <Suspense fallback={<div className="flex justify-center py-16 text-muted-foreground" role="status"><Loader2 className="size-6 animate-spin" /></div>}>
        <CompanyBillingContent companyId={access.companyId} />
      </Suspense>
    </div>
  );
}

function CompanyBillingContent({ companyId }: { companyId: string }) {
  const { lang } = usePreferences();
  const text = subscriptionText(lang).billing;
  const { data } = useSuspenseQuery(companyBillingQueryOptions(companyId));
  const activePlan = data.plans.find((plan) => plan.id === data.subscription?.plan_id);
  const hasPendingPayment = data.payments.some((payment) => payment.status === "pending");
  const queryClient = useQueryClient();
  const [planId, setPlanId] = useState(data.plans[0]?.id ?? "");
  const [periods, setPeriods] = useState("1");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const selectedPlan = data.plans.find((plan) => plan.id === planId);
  const periodCount = Math.max(1, Math.min(12, Number(periods) || 1));
  const total = (selectedPlan?.price ?? 0) * periodCount;
  const submit = useMutation({
    mutationFn: useServerFn(submitCompanySubscriptionPayment),
    onSuccess: async () => {
      toast.success(text.submitted);
      setReference("");
      setNote("");
      await queryClient.invalidateQueries({ queryKey: ["company-billing", companyId] });
    },
    onError: (error) => {
      const code = error instanceof Error ? error.message : "";
      toast.error(code === "PAYMENT_PENDING_EXISTS" ? text.pendingExists : text.error);
    },
  });

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(data.paymentAddress);
      toast.success(text.copied);
    } catch {
      toast.error(text.error);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!planId) return;
    submit.mutate({ data: {
      companyId,
      planId,
      periods: periodCount,
      reference: reference.trim(),
      paidOn,
      note,
    } });
  };

  return (
    <div className="space-y-6">
      <Card className="rounded-lg shadow-sm">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center gap-2"><CreditCard className="size-5 text-primary" /><h2 className="font-semibold">{text.current}</h2></div>
          {data.subscription ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium">{activePlan ? (lang === "ar" ? activePlan.name_ar : activePlan.name_en) : text.noSubscription}</p>
                <p className="text-sm text-muted-foreground">{text.ends}: {data.subscription.current_period_end ? formatDate(data.subscription.current_period_end, lang) : "—"}</p>
              </div>
              <Badge variant={data.subscription.status === "active" ? "secondary" : "outline"}>{statusText(data.subscription.status, text)}</Badge>
            </div>
          ) : <p className="text-sm text-muted-foreground">{text.noSubscription}</p>}
        </CardContent>
      </Card>

      <section className="space-y-3" aria-labelledby="available-plans-title">
        <h2 id="available-plans-title" className="text-lg font-semibold">{text.plans}</h2>
        {data.plans.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">{text.noPlans}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {data.plans.map((plan) => (
              <li key={plan.id}>
                <Card className={`h-full rounded-lg shadow-sm ${plan.id === planId ? "border-primary" : ""}`}>
                  <CardContent className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words font-semibold">{lang === "ar" ? plan.name_ar : plan.name_en}</h3>
                        <p className="mt-1 break-words text-sm text-muted-foreground">{lang === "ar" ? plan.description_ar : plan.description_en}</p>
                      </div>
                      {plan.id === planId && <Badge variant="secondary"><Check className="me-1 size-3" />{text.plan}</Badge>}
                    </div>
                    <p className="text-xl font-semibold tabular-nums" dir="ltr">{formatMoney(plan.price, plan.currency, lang)}</p>
                    <p className="text-sm text-muted-foreground">
                      {plan.duration_days} {text.days} · {plan.max_employees === null ? text.unlimited : `${plan.max_employees} ${text.employees}`}
                    </p>
                    <Button type="button" variant={plan.id === planId ? "secondary" : "outline"} size="sm" onClick={() => setPlanId(plan.id)}>
                      {plan.id === planId ? text.plan : text.selectPlan}
                    </Button>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Card className="rounded-lg border-primary/30 shadow-sm">
        <CardContent className="space-y-5 p-5">
          <div className="space-y-2">
            <h2 className="font-semibold">{text.transferTitle}</h2>
            <p className="text-sm text-muted-foreground">{text.transferBody}</p>
            <div className="flex flex-wrap items-center gap-3 rounded-md bg-muted/60 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{text.address}</p>
                <p className="break-all text-lg font-semibold tabular-nums" dir="ltr">{data.paymentAddress}</p>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void copyAddress()}>
                <Copy />{text.copy}
              </Button>
            </div>
            {(lang === "ar" ? data.instructionsAr : data.instructionsEn).trim() && (
              <p className="whitespace-pre-wrap rounded-md border p-3 text-sm">{lang === "ar" ? data.instructionsAr : data.instructionsEn}</p>
            )}
          </div>

          {hasPendingPayment ? (
            <div role="status" className="rounded-md border border-primary/30 bg-primary/5 p-4 text-sm">{text.pendingExists}</div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 border-t pt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="billing-plan">{text.plan}</Label>
                  <Select value={planId} onValueChange={setPlanId} disabled={data.plans.length === 0}>
                    <SelectTrigger id="billing-plan"><SelectValue placeholder={text.noPlans} /></SelectTrigger>
                    <SelectContent>
                      {data.plans.map((plan) => <SelectItem key={plan.id} value={plan.id}>{lang === "ar" ? plan.name_ar : plan.name_en}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="billing-periods">{text.periods}</Label>
                  <Input id="billing-periods" type="number" min="1" max="12" value={periods} onChange={(event) => setPeriods(event.target.value)} required />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="billing-reference">{text.reference}</Label>
                  <Input id="billing-reference" value={reference} onChange={(event) => setReference(event.target.value)} minLength={2} maxLength={100} required />
                  <p className="text-xs text-muted-foreground">{text.referenceHint}</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="billing-paid-on">{text.paidOn}</Label>
                  <Input id="billing-paid-on" type="date" value={paidOn} onChange={(event) => setPaidOn(event.target.value)} required />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="billing-note">{text.note}</Label>
                <Textarea id="billing-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
              </div>
              <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">{text.total}: <strong className="text-lg text-foreground tabular-nums" dir="ltr">{formatMoney(total, selectedPlan?.currency ?? "EGP", lang)}</strong></p>
                <Button type="submit" disabled={!selectedPlan || !reference.trim() || submit.isPending}>
                  {submit.isPending && <Loader2 className="animate-spin" />}{submit.isPending ? text.submitting : text.submit}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <section className="space-y-3" aria-labelledby="recent-payments-title">
        <h2 id="recent-payments-title" className="text-lg font-semibold">{text.payments}</h2>
        {data.payments.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{text.noPayments}</p>
        ) : (
          <ul className="space-y-2">
            {data.payments.map((payment) => (
              <li key={payment.id}>
                <Card className="rounded-lg shadow-none">
                  <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-medium tabular-nums" dir="ltr">{formatMoney(payment.amount, payment.currency, lang)} · {payment.reference}</p>
                      <p className="text-sm text-muted-foreground">{payment.plan_name_ar && lang === "ar" ? payment.plan_name_ar : payment.plan_name_en} · {formatDate(payment.created_at, lang)}</p>
                      {payment.review_note && <p className="mt-1 text-sm">{text.reviewNote}: {payment.review_note}</p>}
                    </div>
                    <Badge variant={payment.status === "approved" ? "secondary" : payment.status === "pending" ? "default" : "outline"}>{statusText(payment.status, text)}</Badge>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function formatMoney(amount: number, currency: string, lang: "ar" | "en") {
  return new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-EG", { style: "currency", currency }).format(amount);
}

function formatDate(value: string, lang: "ar" | "en") {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-EG", { dateStyle: "medium" }).format(date);
}

function statusText(status: string, text: ReturnType<typeof subscriptionText>["billing"]) {
  switch (status) {
    case "active": return text.active;
    case "trial": return text.trial;
    case "expired": return text.expired;
    case "suspended": return text.suspended;
    case "pending": return text.pending;
    case "approved": return text.approved;
    case "rejected": return text.rejected;
    default: return status;
  }
}