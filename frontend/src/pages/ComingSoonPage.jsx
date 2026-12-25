import { useSearchParams } from 'react-router-dom';
import ComingSoon from '@/components/ui/ComingSoon';

/** /soon?name=… : 메뉴만 있고 화면은 아직 없는 곳 */
export default function ComingSoonPage() {
  const [params] = useSearchParams();
  return <ComingSoon name={params.get('name') || ''} />;
}
