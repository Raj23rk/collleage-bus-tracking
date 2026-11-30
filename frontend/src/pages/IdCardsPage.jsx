import { useEffect, useState } from 'react';
import { Printer, Search } from 'lucide-react';
import api from '../services/api';
import StudentIdCard from '../components/StudentIdCard';

export default function IdCardsPage() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/students').then((res) => setStudents(res.data));
  }, []);

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return (
      !q ||
      s.userId?.name?.toLowerCase().includes(q) ||
      s.registerNumber?.toLowerCase().includes(q) ||
      s.busPassId?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Bus Pass ID Cards</h1>
          <p className="text-sm text-slate-500">
            Digital ID cards with QR code, Parent Mobile, and Staff Contact Number
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter students..."
              className="pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            />
          </div>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print All</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map((s) => (
          <StudentIdCard key={s._id} student={s} showPrintButton={true} />
        ))}
      </div>
    </div>
  );
}
