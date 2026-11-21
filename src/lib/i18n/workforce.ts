import type { Language } from "@/lib/i18n/messages";

const en = {
  shifts: {
    title: "Shifts", subtitle: "Work times, work days and who works which shift.",
    tabShifts: "Shifts", tabRoster: "Assignments", add: "New shift", edit: "Edit shift",
    name: "Name", start: "Starts", end: "Ends", grace: "Grace (minutes)", days: "Work days", active: "Active",
    inactive: "Inactive", none: "No shifts yet.", noShift: "No shift", employee: "Employee", shift: "Shift",
    rosterEmpty: "No active employees.", saved: "Shift saved", deleted: "Shift deleted", assigned: "Shift updated",
    deleteTitle: "Delete this shift?", deleteBody: "This cannot be undone.", overnight: "ends next day",
    myShift: "Your shift",
  },
  leave: {
    title: "Leave", subtitle: "Leave requests, approvals and yearly balances.",
    tabMine: "My leave", tabRequests: "Requests", tabBalances: "Balances", tabTypes: "Leave types",
    request: "Request leave", type: "Leave type", from: "From", to: "To", reason: "Reason (optional)", submit: "Send request",
    myRequests: "My requests", noRequests: "No leave requests.", noTypes: "No leave types yet. The company owner or a leave manager adds them.",
    noBalances: "No leave balances for this year.", noActiveTypes: "There are no active leave types available for requests.",
    noTeamRequests: "No requests to show.", inactive: "Inactive", reviewRequest: "Review request",
    days: "days", allowance: "Allowance", used: "Used", pending: "Pending", remaining: "Remaining", unlimited: "Unlimited",
    approve: "Approve", reject: "Reject", cancel: "Cancel request", note: "Note (optional)",
    statuses: { pending: "Pending", approved: "Approved", rejected: "Rejected", cancelled: "Cancelled" },
    all: "All", paid: "Paid", unpaid: "Unpaid", addType: "New leave type", editType: "Edit leave type",
    annualDays: "Days per year (empty = unlimited)", name: "Name", active: "Active", year: "Year",
    sent: "Request sent", decided: "Decision saved", cancelled: "Request cancelled", saved: "Saved", deleted: "Deleted",
    deleteType: "Delete this leave type?", editAllowance: "Set allowance", allowanceHint: "Empty = use the leave type's default.",
    employee: "Employee", decidedBy: "Decided by",
  },
  common: { save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", close: "Close", error: "Something went wrong. Try again." },
  weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  errors: {
    FORBIDDEN: "You don't have permission to do this.",
    INVALID_SHIFT: "Check the shift details.", SHIFT_IN_USE: "This shift is assigned to employees. Reassign them first.",
    INVALID_LEAVE_TYPE: "Choose a valid leave type.", INVALID_LEAVE_DATES: "Check the dates.",
    LEAVE_CROSSES_YEAR: "A request must stay within one calendar year.", LEAVE_OVERLAP: "You already have leave on these dates.",
    LEAVE_BALANCE_EXCEEDED: "Not enough leave balance.", LEAVE_NO_WORK_DAYS: "These dates contain no work days.",
    LEAVE_ALREADY_DECIDED: "This request was already decided.", LEAVE_NOT_CANCELLABLE: "This request can no longer be cancelled.",
    CANNOT_DECIDE_OWN_LEAVE: "You can't decide your own leave request.", LEAVE_TYPE_IN_USE: "This leave type has requests. Deactivate it instead.",
    INVALID_LEAVE_BALANCE: "Check the allowance.", SUBSCRIPTION_INACTIVE: "The company subscription is not active.",
  } as Record<string, string>,
};

export type WorkforceMessages = typeof en;

const ar: WorkforceMessages = {
  shifts: {
    title: "الورديات", subtitle: "أوقات العمل وأيامه ومن يعمل في كل وردية.",
    tabShifts: "الورديات", tabRoster: "التعيينات", add: "وردية جديدة", edit: "تعديل الوردية",
    name: "الاسم", start: "تبدأ", end: "تنتهي", grace: "مهلة التأخير (دقائق)", days: "أيام العمل", active: "مفعّلة",
    inactive: "غير مفعّلة", none: "لا توجد ورديات بعد.", noShift: "بدون وردية", employee: "الموظف", shift: "الوردية",
    rosterEmpty: "لا يوجد موظفون نشطون.", saved: "تم حفظ الوردية", deleted: "تم حذف الوردية", assigned: "تم تحديث الوردية",
    deleteTitle: "حذف هذه الوردية؟", deleteBody: "لا يمكن التراجع عن ذلك.", overnight: "تنتهي في اليوم التالي",
    myShift: "ورديتك",
  },
  leave: {
    title: "الإجازات", subtitle: "طلبات الإجازة والموافقات والأرصدة السنوية.",
    tabMine: "إجازاتي", tabRequests: "الطلبات", tabBalances: "الأرصدة", tabTypes: "أنواع الإجازات",
    request: "طلب إجازة", type: "نوع الإجازة", from: "من", to: "إلى", reason: "السبب (اختياري)", submit: "إرسال الطلب",
    myRequests: "طلباتي", noRequests: "لا توجد طلبات إجازة.", noTypes: "لا توجد أنواع إجازات بعد. يضيفها مالك الشركة أو مسؤول الإجازات.",
    noBalances: "لا توجد أرصدة إجازات لهذه السنة.", noActiveTypes: "لا توجد أنواع إجازات مفعّلة للطلب.",
    noTeamRequests: "لا توجد طلبات لعرضها.", inactive: "غير مفعّل", reviewRequest: "مراجعة الطلب",
    days: "يوم", allowance: "الرصيد", used: "المستخدم", pending: "قيد الانتظار", remaining: "المتبقي", unlimited: "غير محدود",
    approve: "موافقة", reject: "رفض", cancel: "إلغاء الطلب", note: "ملاحظة (اختياري)",
    statuses: { pending: "قيد الانتظار", approved: "مقبول", rejected: "مرفوض", cancelled: "ملغى" },
    all: "الكل", paid: "مدفوعة", unpaid: "غير مدفوعة", addType: "نوع إجازة جديد", editType: "تعديل نوع الإجازة",
    annualDays: "الأيام في السنة (فارغ = غير محدود)", name: "الاسم", active: "مفعّل", year: "السنة",
    sent: "تم إرسال الطلب", decided: "تم حفظ القرار", cancelled: "تم إلغاء الطلب", saved: "تم الحفظ", deleted: "تم الحذف",
    deleteType: "حذف نوع الإجازة هذا؟", editAllowance: "تعديل الرصيد", allowanceHint: "فارغ = استخدام الرصيد الافتراضي لنوع الإجازة.",
    employee: "الموظف", decidedBy: "صاحب القرار",
  },
  common: { save: "حفظ", cancel: "إلغاء", delete: "حذف", edit: "تعديل", close: "إغلاق", error: "حدث خطأ. حاول مجدداً." },
  weekdays: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  errors: {
    FORBIDDEN: "ليست لديك صلاحية لتنفيذ هذا الإجراء.",
    INVALID_SHIFT: "تحقق من بيانات الوردية.", SHIFT_IN_USE: "هذه الوردية معيّنة لموظفين. انقلهم إلى وردية أخرى أولاً.",
    INVALID_LEAVE_TYPE: "اختر نوع إجازة صحيحاً.", INVALID_LEAVE_DATES: "تحقق من التواريخ.",
    LEAVE_CROSSES_YEAR: "يجب أن يكون الطلب داخل سنة ميلادية واحدة.", LEAVE_OVERLAP: "لديك إجازة في هذه التواريخ بالفعل.",
    LEAVE_BALANCE_EXCEEDED: "رصيد الإجازة غير كافٍ.", LEAVE_NO_WORK_DAYS: "لا تتضمن هذه التواريخ أيام عمل.",
    LEAVE_ALREADY_DECIDED: "تم البت في هذا الطلب مسبقاً.", LEAVE_NOT_CANCELLABLE: "لم يعد بالإمكان إلغاء هذا الطلب.",
    CANNOT_DECIDE_OWN_LEAVE: "لا يمكنك البت في طلب إجازتك.", LEAVE_TYPE_IN_USE: "يوجد طلبات على هذا النوع. أوقف تفعيله بدلاً من حذفه.",
    INVALID_LEAVE_BALANCE: "تحقق من الرصيد.", SUBSCRIPTION_INACTIVE: "اشتراك الشركة غير نشط.",
  },
};

export const workforceMessages: Record<Language, WorkforceMessages> = { en, ar };

export function workforceError(err: unknown, w: WorkforceMessages): string {
  const code = err instanceof Error ? err.message : "";
  return w.errors[code] ?? w.common.error;
}
