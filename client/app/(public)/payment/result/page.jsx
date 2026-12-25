import { Suspense } from 'react';
import PaymentResult from './PaymentResult';

export const metadata = { title: 'Payment result' };

export default function PaymentResultPage() {
  return (
    <section className="section bg-leaf-pattern">
      <div className="container-x">
        <Suspense fallback={<div className="skeleton mx-auto h-72 max-w-lg" />}>
          <PaymentResult />
        </Suspense>
      </div>
    </section>
  );
}
