import { useEffect, useState } from 'react';
import api from '../services/api';
import StudentIdCard from '../components/StudentIdCard';

export default function MyIdCardPage() {
  const [student, setStudent] = useState(null);

  useEffect(() => {
    api.get('/students/me').then((res) => setStudent(res.data.student));
  }, []);

  if (!student) {
    return <div className="p-6 text-sm text-slate-500">Loading your Digital Bus Pass ID Card...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="no-print">
        <h1 className="text-2xl font-bold text-slate-900">My Digital Bus Pass ID Card</h1>
        <p className="text-sm text-slate-500">
          Show this QR code to the bus/gate scanner to board and start live tracking
        </p>
      </div>
      <div className="flex justify-center py-4">
        <StudentIdCard student={student} showPrintButton={true} />
      </div>
    </div>
  );
}
