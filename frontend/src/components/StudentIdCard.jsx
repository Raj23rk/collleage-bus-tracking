import { QRCodeSVG } from 'qrcode.react';
import { Printer } from 'lucide-react';

function formatDate(value) {
  if (!value) return new Date().toLocaleDateString('en-GB');
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB');
}

function BusIllustration() {
  return (
    <svg viewBox="0 0 140 90" className="w-28 h-20 shrink-0 drop-shadow-sm" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="72" cy="80" rx="56" ry="5" fill="#94a3b8" opacity="0.35" />
      {/* Bus body */}
      <rect x="14" y="18" width="112" height="52" rx="9" fill="#1d4ed8" stroke="#0f2f6b" strokeWidth="2" />
      {/* Roof highlight */}
      <rect x="20" y="21" width="100" height="6" rx="3" fill="#60a5fa" opacity="0.65" />
      {/* Front windshield + side windows */}
      <rect x="20" y="29" width="28" height="20" rx="3" fill="#dbeafe" stroke="#1e3a8a" strokeWidth="1.5" />
      <rect x="52" y="29" width="22" height="17" rx="2" fill="#dbeafe" stroke="#1e3a8a" strokeWidth="1.2" />
      <rect x="78" y="29" width="22" height="17" rx="2" fill="#dbeafe" stroke="#1e3a8a" strokeWidth="1.2" />
      <rect x="104" y="29" width="16" height="17" rx="2" fill="#dbeafe" stroke="#1e3a8a" strokeWidth="1.2" />
      {/* Side stripe */}
      <rect x="15" y="51" width="110" height="5" fill="#facc15" />
      {/* Label */}
      <text x="82" y="64" textAnchor="middle" fill="#ffffff" fontSize="6.5" fontWeight="bold" fontFamily="sans-serif">
        COLLEGE BUS
      </text>
      {/* Headlights */}
      <circle cx="20" cy="61" r="2.5" fill="#fef08a" />
      <circle cx="28" cy="61" r="2" fill="#fde047" />
      {/* Wheels */}
      <circle cx="38" cy="71" r="9" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
      <circle cx="38" cy="71" r="4" fill="#cbd5e1" />
      <circle cx="102" cy="71" r="9" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
      <circle cx="102" cy="71" r="4" fill="#cbd5e1" />
    </svg>
  );
}

export default function StudentIdCard({ student, showPrintButton = false }) {
  if (!student) return null;

  const name = student.userId?.name || student.name || 'Student';
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const validFrom = formatDate(student.validFrom || student.createdAt);
  const dob = student.dateOfBirth ? formatDate(student.dateOfBirth) : null;

  return (
    <div className="print-card space-y-3 max-w-lg w-full mx-auto">
      {/* FRONT OF BUS PASS SMART CARD */}
      <div className="rounded-2xl border-2 border-[#9ec5ef] bg-gradient-to-br from-[#f2f8ff] via-[#e4f0fd] to-[#d5e7fc] shadow-md overflow-hidden">
        {/* Top Header */}
        <div className="px-3.5 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
          {/* Left Emblem */}
          <div className="w-10 h-10 rounded-full bg-white/90 border border-slate-300 flex items-center justify-center shrink-0 shadow-2xs">
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#0b3a75]" fill="currentColor">
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm0 2.18l6 2.25v4.66c0 4.05-2.59 7.83-6 8.85-3.41-1.02-6-4.8-6-8.85V6.43l6-2.25z" />
              <circle cx="12" cy="11" r="2.5" />
            </svg>
          </div>

          {/* Center Authority + Navy Banner */}
          <div className="flex-1 min-w-0 text-center">
            <div className="text-[10px] sm:text-[11px] font-extrabold tracking-wider text-[#0b2f66] uppercase leading-tight">
              College Transport Department
            </div>
            <div className="mt-1 bg-[#0b3a75] text-white rounded-xl px-3 py-1 text-[11px] sm:text-xs font-extrabold tracking-wide uppercase shadow-2xs">
              College Bus Travel Smart Card
            </div>
          </div>

          {/* Right Status Seal */}
          <div
            className={`w-10 h-10 rounded-full border-2 flex items-center justify-center shrink-0 text-[8px] font-extrabold uppercase text-center leading-tight shadow-2xs ${
              student.passStatus === 'Active'
                ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                : 'bg-red-50 border-red-600 text-red-800'
            }`}
          >
            {student.passStatus || 'Active'}
          </div>
        </div>

        {/* Subtitle */}
        <div className="text-center text-[10px] font-bold text-slate-800 px-3">
          Authorized Travel in All College-Run Buses
        </div>

        {/* Main Body: Photo + Details + Bus Illustration */}
        <div className="px-3.5 py-2.5 flex items-center gap-3">
          {/* Passport Photo */}
          <div className="w-20 h-24 rounded-lg border-2 border-slate-300 bg-white overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
            {student.photoUrl ? (
              <img src={student.photoUrl} alt={name} className="w-full h-full object-cover" />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center text-white font-bold text-xl"
                style={{ backgroundColor: student.avatarColor || '#0b3a75' }}
              >
                {initials}
              </div>
            )}
          </div>

          {/* Details Table */}
          <div className="flex-1 min-w-0 text-[11px] space-y-0.5 text-slate-900">
            <div className="grid grid-cols-[72px_1fr] gap-1">
              <span className="font-semibold text-slate-700">Name</span>
              <span className="font-extrabold truncate">: {name.toUpperCase()}</span>
            </div>
            <div className="grid grid-cols-[72px_1fr] gap-1">
              <span className="font-semibold text-slate-700">Card No.</span>
              <span className="font-mono font-bold text-[#0b3a75] truncate">: {student.busPassId}</span>
            </div>
            <div className="grid grid-cols-[72px_1fr] gap-1">
              <span className="font-semibold text-slate-700">Reg. No.</span>
              <span className="font-semibold truncate">: {student.registerNumber || '-'}</span>
            </div>
            {dob && (
              <div className="grid grid-cols-[72px_1fr] gap-1">
                <span className="font-semibold text-slate-700">Date of Birth</span>
                <span className="font-semibold truncate">: {dob}</span>
              </div>
            )}
            <div className="grid grid-cols-[72px_1fr] gap-1">
              <span className="font-semibold text-slate-700">Dept / Yr</span>
              <span className="font-semibold truncate">
                : {student.department || '-'} {student.year ? `(${student.year})` : ''}
              </span>
            </div>
            <div className="grid grid-cols-[72px_1fr] gap-1">
              <span className="font-semibold text-slate-700">Bus / Stop</span>
              <span className="font-semibold truncate">
                : {student.busId?.busNumber || 'Unassigned'} • {student.stopId?.stopName || 'Not Set'}
              </span>
            </div>
            <div className="grid grid-cols-[72px_1fr] gap-1">
              <span className="font-semibold text-slate-700">Valid From</span>
              <span className="font-semibold truncate">: {validFrom}</span>
            </div>
          </div>

          {/* Right Bus Graphic */}
          <div className="hidden sm:flex items-end">
            <BusIllustration />
          </div>
        </div>

        {/* Front Bottom Navy Bar */}
        <div className="bg-[#0b3a75] text-white text-[9px] font-bold px-3.5 py-1.5 flex flex-wrap items-center justify-between gap-2 tracking-wide uppercase">
          <span>This card is non-transferable</span>
          <span>Issued by: College Transport Department</span>
        </div>
      </div>

      {/* BACK OF BUS PASS SMART CARD */}
      <div className="rounded-2xl border-2 border-[#9ec5ef] bg-gradient-to-br from-[#f2f8ff] via-[#e4f0fd] to-[#d5e7fc] shadow-md overflow-hidden">
        {/* Back Top Navy Header */}
        <div className="bg-[#0b3a75] text-white text-center py-1.5 px-3 text-xs font-extrabold tracking-wide uppercase">
          College Bus Travel Smart Card
        </div>

        {/* Back Middle Content: QR Left + Instructions Right */}
        <div className="p-3.5 flex items-center gap-4">
          {/* QR Box */}
          <div className="bg-white p-2 rounded-xl border border-slate-300 shadow-2xs flex flex-col items-center shrink-0">
            <QRCodeSVG value={student.busPassId || 'INVALID'} size={92} level="M" />
            <div className="mt-1 font-mono text-[10px] font-extrabold text-slate-900 tracking-tight">
              {student.busPassId}
            </div>
          </div>

          {/* Instructions & Emergency Contacts */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="h-px flex-1 bg-slate-400/60" />
              <span className="text-[11px] font-extrabold text-[#0b3a75] tracking-wider uppercase">
                Instructions
              </span>
              <div className="h-px flex-1 bg-slate-400/60" />
            </div>
            <ul className="text-[10px] text-slate-800 space-y-1 list-disc pl-3.5 leading-snug">
              <li>This card is valid for travel in assigned college buses.</li>
              <li>Show this card (QR Code) to the staff/scanner while boarding.</li>
              <li>
                <span className="font-semibold">Parents:</span>{' '}
                {student.parentMobile || 'Not set'}
                {student.parent2Mobile ? ` / ${student.parent2Mobile}` : ''}
              </li>
              <li>
                <span className="font-semibold">Staff:</span>{' '}
                {student.staffName || 'Coordinator'} ({student.staffNumber || 'Not set'})
              </li>
              <li>This card is valid only for the card holder. Misuse is punishable.</li>
            </ul>
          </div>
        </div>

        {/* Back Bottom Navy Bar */}
        <div className="bg-[#0b3a75] text-white text-center text-[9px] font-bold py-1.5 px-3 uppercase tracking-wide">
          If found, please return to the nearest College Transport Office
        </div>
      </div>

      {showPrintButton && (
        <button
          onClick={() => window.print()}
          className="no-print w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0b3a75] hover:bg-[#092d5c] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Save Smart Bus Pass Card</span>
        </button>
      )}
    </div>
  );
}
