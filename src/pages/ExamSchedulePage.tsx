import { PageHeader } from '../components/layout/PageHeader';
import { Schedule } from '../features/examSchedule/Schedule';
import '../styles/examSchedule.css';

/* 공정표 — 실기 6시간을 공정마다 나눠 계획하고 실제 시간을 잽니다 */
export default function ExamSchedulePage() {
  return (
    <div className="pg-schedule">
      <PageHeader title="공정표" sub="실기 6시간을 공정마다 나눠 계획하고, 연습할 때 걸린 실제 시간을 재서 비교합니다." />
      <Schedule />
    </div>
  );
}
