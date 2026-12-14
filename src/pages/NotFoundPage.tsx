import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';

export default function NotFoundPage() {
  return (
    <>
      <PageHeader title="없는 화면" sub="주소에 맞는 화면이 없습니다." />
      <div className="empty">아직 옮기지 않았거나 없는 화면입니다. <Link to="/map">작업대 지도</Link>에서 칸을 찾아보십시오.</div>
    </>
  );
}
