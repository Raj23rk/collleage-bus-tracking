import { QRCodeSVG } from 'qrcode.react';
import { Phone, ShieldCheck, Bus, MapPin, Printer, UserCheck } from 'lucide-react';

export default function StudentIdCard({ student, showPrintButton = false }) {
  if (!student) return null;

  const name = student.userId?.name || 'Student';
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="print-card bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden max-w-md w-full">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white px-5 py-3.5 flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-blue-100 font-semibold">
            College Transport Authority
          </div>
          <div className="text-base font-bold">STUDENT BUS PASS ID CARD</div>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
            student.passStatus === 'Active'
              ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/40'
              : 'bg-red-500/30 text-red-100 border border-red-300/40'
          }`}
        >
          {student.passStatus}
        </span>
      </div>

      {/* Main Body */}
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-xl shrink-0 shadow-sm"
            style={{ backgroundColor: student.avatarColor || '#2563eb' }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold text-slate-900 truncate">{name}</h3>
            <p className="text-xs font-semibold text-blue-600">
              Reg No: {student.registerNumber}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {student.department} • {student.year}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Blood Group: <span className="font-semibold text-red-600">{student.bloodGroup || 'O+'}</span>
            </p>
          </div>
        </div>

        {/* Route & Bus Details */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <Bus className="w-4 h-4 text-blue-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400 uppercase">Assigned Bus</div>
              <div className="font-semibold text-slate-800 truncate">
                {student.busId?.busNumber || 'Unassigned'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] text-slate-400 uppercase">Boarding Stop</div>
              <div className="font-semibold text-slate-800 truncate">
                {student.stopId?.stopName || 'Not Set'}
              </div>
            </div>
          </div>
        </div>

        {/* Parent Mobile & Staff Number */}
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2 text-xs">
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-emerald-700" />
              <div>
                <div className="text-[10px] text-emerald-700 font-semibold uppercase">
                  Parent Mobile ({student.parentName})
                </div>
                <div className="font-bold text-slate-900">{student.parentMobile}</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 text-xs">
            <div className="flex items-center gap-2">
              <UserCheck className="w-3.5 h-3.5 text-amber-700" />
              <div>
                <div className="text-[10px] text-amber-700 font-semibold uppercase">
                  Staff Contact ({student.staffName || 'Coordinator'})
                </div>
                <div className="font-bold text-slate-900">{student.staffNumber}</div>
              </div>
            </div>
          </div>
        </div>

        {/* QR Code & Pass ID */}
        <div className="mt-4 pt-4 border-t border-dashed border-slate-200 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Scannable Bus Pass</span>
            </div>
            <div className="font-mono text-sm font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-md inline-block">
              {student.busPassId}
            </div>
            <div className="text-[11px] text-slate-500">
              Status:{' '}
              <span className="font-semibold text-slate-800">{student.trackingStatus}</span>
            </div>
          </div>
          <div className="p-2 bg-white border border-slate-200 rounded-xl shadow-xs">
            <QRCodeSVG value={student.busPassId} size={84} level="M" />
          </div>
        </div>

        {showPrintButton && (
          <button
            onClick={() => window.print()}
            className="no-print mt-4 w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save ID Card</span>
          </button>
        )}
      </div>
    </div>
  );
}
