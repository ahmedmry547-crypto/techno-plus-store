import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { apps } from '../data/mockApps';
import { useLocal } from '../lib/store';
import { AppGrid } from '../components/ui';

export default function Favorites() {
  const [favs] = useLocal('favorites', []);
  const list = apps.filter((a) => favs.includes(a.slug));

  return (
    <div className="space-y-5">
      <h1 className="h2 flex items-center gap-2">
        <Heart size={22} className="text-rose-400" />
        المفضلة
      </h1>
      {list.length ? (
        <AppGrid list={list} />
      ) : (
        <div className="box space-y-3 p-10 text-center">
          <p className="text-mute">لسه ما حفظتش أي تطبيق في المفضلة.</p>
          <Link to="/apps" className="btn !py-2.5">
            تصفّح التطبيقات
          </Link>
        </div>
      )}
    </div>
  );
}
