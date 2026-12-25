import LegalPage from '@/components/LegalPage';

export const metadata = { title: 'Terms & Conditions' };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="20 December 2026"
      sections={[
        ['Service', 'EcoCycle arranges collection of sorted waste from customers in active service areas and forwards it to recycling partners.'],
        ['Requests', 'Estimated weights are for planning only. The final fee is calculated from the actual weight recorded at pickup multiplied by the per-kg price saved when the request was submitted.'],
        ['Cancellation', 'Requests can be cancelled while Requested, Approved or Scheduled. After collection starts, cancellation is not possible.'],
        ['Payment', 'Fees are payable online after collection. A request is considered paid only after the payment gateway confirms the transaction.'],
        ['Prohibited waste', 'Medical, explosive, radioactive and liquid chemical waste are not accepted. Operators may refuse unsafe items.'],
        ['Liability', 'We are not liable for delays caused by weather, strikes or events outside our control. Operators will reschedule when possible.'],
      ]}
    />
  );
}
