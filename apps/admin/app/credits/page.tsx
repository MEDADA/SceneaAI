import { CreditLedger } from "@/components/credit-ledger";
import { getAdminCreditTransactions } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function AdminCreditsPage() {
  const transactions = await getAdminCreditTransactions();

  return <CreditLedger transactions={transactions} />;
}
