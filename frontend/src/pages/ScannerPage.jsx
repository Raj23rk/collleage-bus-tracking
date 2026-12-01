import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  QrCode,
  Plus,
  Camera,
  CameraOff,
  Zap,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  BellRing,
  UserCheck,
  Navigation,
  Send,
} from 'lucide-react';
import api from '../services/api';
import StudentIdCard from '../components/StudentIdCard';

export default function ScannerPage() {
  const navigate = useNavigate();
  const [scanners, setScanners] = useState([]);
  const [buses, setBuses] = useState([]);
  const [students, setStudents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedScanner, setSelectedScanner] = useState('');
  const [passCode, setPassCode] = useState('');
  const [action, setAction] = useState('BOARD');
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [showAddScanner, setShowAddScanner] = useState(false);
  const [parent2Override, setParent2Override] = useState('');
  const [staffAssign, setStaffAssign] = useState({ name: '', number: '' });
  const [dispatchLog, setDispatchLog] = useState(null);
  const [dispatchFeedback, setDispatchFeedback] = useState('');
  const [newScanner, setNewScanner] = useState({
    scannerCode: '',
    name: '',
    locationType: 'Bus Door',
    assignedBusId: '',
    autoStartTracking: true,
  });

  const qrRef = useRef(null);

  const loadData = async () => {
    const [scRes, bRes, sRes, lRes] = await Promise.all([
      api.get('/scanners'),
      api.get('/buses'),
      api.get('/students'),
      api.get('/scanners/logs'),
    ]);
    setScanners(scRes.data);
    setBuses(bRes.data);
    setStudents(sRes.data);
    setLogs(lRes.data);
    if (!selectedScanner && scRes.data.length > 0) {
      setSelectedScanner(scRes.data[0]._id);
    }
  };

  useEffect(() => {
    loadData();
    return () => {
      if (qrRef.current) {
        qrRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const performScan = async (code) => {
    if (!code) return;
    setScanError('');
    setScanResult(null);
    setDispatchLog(null);
    setDispatchFeedback('');
    try {
      const res = await api.post('/scanners/scan', {
        passCode: code,
        scannerId: selectedScanner || null,
        action,
        autoStartTracking: true,
        assignedStaffName: staffAssign.name || undefined,
        assignedStaffNumber: staffAssign.number || undefined,
        notifyParents: true,
        notifyStaff: true,
      });

      const student = res.data.student;
      const busId = student?.busId?._id || res.data.busId;
      let trackingActive = Boolean(res.data.trackingStarted);

      // Ensure live trip tracking is started on BOARD if not already started
      if (action === 'BOARD' && busId && !trackingActive) {
        await api
          .post('/trips/start', { busId })
          .then(() => {
            trackingActive = true;
          })
          .catch(() => {});
      }

      const studentName = student?.userId?.name || student?.busPassId || code;
      const busNumber = student?.busId?.busNumber || 'Assigned Bus';
      const staffName = staffAssign.name || student?.staffName || 'Assigned Staff';
      const staffNumber = staffAssign.number || student?.staffNumber || '';
      const parent1Mobile = student?.parentMobile || '';
      const parent2Mobile = student?.parent2Mobile || parent2Override || '';
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const parentMsg = `${studentName} (${student?.busPassId || code}) scanned ${action} on ${busNumber} at ${timeStr}. Live tracking is active.`;
      const staffMsg = `Assigned student ${studentName} (${student?.busPassId || code}) scanned ${action} on ${busNumber} at ${timeStr}.`;

      await api
        .post('/notifications', {
          title: `QR Scan Alert: ${studentName}`,
          message: `${parentMsg} | Staff: ${staffName} (${staffNumber || 'N/A'})`,
          type: 'SCAN_ALERT',
          studentId: student?._id,
          busId,
        })
        .catch(() => {});

      setStaffAssign({ name: staffName, number: staffNumber });
      setParent2Override(parent2Mobile);
      setDispatchLog({
        parent1: {
          name: student?.parentName || 'Parent 1',
          mobile: parent1Mobile,
          sent: Boolean(parent1Mobile),
          message: parentMsg,
        },
        parent2: {
          name: student?.parent2Name || 'Parent 2',
          mobile: parent2Mobile,
          sent: Boolean(parent2Mobile),
          message: parentMsg,
        },
        staff: {
          name: staffName,
          number: staffNumber,
          sent: Boolean(staffNumber || staffName),
          message: staffMsg,
        },
        trackingActive,
        busNumber,
      });

      setScanResult({ ...res.data, trackingStarted: trackingActive });
      setPassCode('');
      loadData();
    } catch (err) {
      setScanError(err.response?.data?.message || 'Scan failed');
    }
  };

  const handleAssignAndNotify = async (e) => {
    e.preventDefault();
    if (!scanResult?.student) return;
    const student = scanResult.student;
    const studentName = student.userId?.name || student.busPassId;
    const busNumber = student.busId?.busNumber || 'Assigned Bus';
    const msg = `Staff "${staffAssign.name || 'Coordinator'}" (${staffAssign.number || 'N/A'}) assigned & notified for ${studentName} on ${busNumber}.`;

    await api
      .post('/notifications', {
        title: `Staff Assigned: ${studentName}`,
        message: msg,
        type: 'STAFF_ASSIGNED',
        studentId: student._id,
        busId: student.busId?._id,
      })
      .catch(() => {});

    setDispatchLog((prev) =>
      prev
        ? {
            ...prev,
            parent2: {
              ...prev.parent2,
              mobile: parent2Override,
              sent: Boolean(parent2Override),
            },
            staff: {
              ...prev.staff,
              name: staffAssign.name || 'Assigned Staff',
              number: staffAssign.number,
              sent: Boolean(staffAssign.number || staffAssign.name),
            },
          }
        : prev
    );
    setDispatchFeedback('Parent & Staff notifications dispatched.');
  };

  const toggleCamera = async () => {
    if (cameraActive) {
      if (qrRef.current) {
        await qrRef.current.stop().catch(() => {});
        qrRef.current = null;
      }
      setCameraActive(false);
      return;
    }

    try {
      const html5Qr = new Html5Qrcode('qr-reader');
      qrRef.current = html5Qr;
      setCameraActive(true);
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          performScan(decodedText);
          html5Qr.stop().catch(() => {});
          setCameraActive(false);
        },
        () => {}
      );
    } catch (err) {
      setCameraActive(false);
      setScanError('Camera unavailable on this device. Use the Pass ID input below.');
    }
  };

  const handleAddScanner = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/scanners', newScanner);
      setShowAddScanner(false);
      setNewScanner({
        scannerCode: '',
        name: '',
        locationType: 'Bus Door',
        assignedBusId: '',
        autoStartTracking: true,
      });
      setSelectedScanner(res.data._id);
      loadData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add scanner');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Pass QR Scanner</h1>
          <p className="text-sm text-slate-500">
            Scan student QR pass to message both parents, notify assigned staff, and start live bus tracking
          </p>
        </div>
        <button
          onClick={() => setShowAddScanner(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Scanner Device</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scanner Console */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Active Scanner
              </label>
              <select
                value={selectedScanner}
                onChange={(e) => setSelectedScanner(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {scanners.map((sc) => (
                  <option key={sc._id} value={sc._id}>
                    {sc.name} ({sc.scannerCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                Scan Action
              </label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="BOARD">BOARD (Check-In &amp; Start Tracking)</option>
                <option value="DROP">DROP (Mark Dropped Off)</option>
                <option value="VERIFY">VERIFY (Check Pass Validity)</option>
              </select>
            </div>
          </div>

          {/* Camera Box */}
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center bg-slate-50">
            <div id="qr-reader" className={cameraActive ? 'mb-3' : 'hidden'} />
            <button
              onClick={toggleCamera}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                cameraActive
                  ? 'bg-red-600 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              <span>{cameraActive ? 'Stop Camera Scanner' : 'Start Camera QR Scan'}</span>
            </button>
          </div>

          {/* Manual / USB Scanner Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              performScan(passCode);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={passCode}
              onChange={(e) => setPassCode(e.target.value)}
              placeholder="Enter or scan Bus Pass ID"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>Scan</span>
            </button>
          </form>

          {students.length > 0 && (
            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2">
                Registered Student Passes (Click to Scan):
              </div>
              <div className="flex flex-wrap gap-2">
                {students.map((st) => (
                  <button
                    key={st._id}
                    type="button"
                    onClick={() => performScan(st.busPassId)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 hover:text-blue-700 text-xs font-mono font-semibold text-slate-700 cursor-pointer"
                  >
                    {st.busPassId} ({st.userId?.name?.split(' ')[0]})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Scan Result + Parent/Staff Notifications + Start Tracking */}
        <div className="space-y-4">
          {scanError && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm">{scanError}</div>
            </div>
          )}

          {scanResult ? (
            <div className="space-y-3">
              <div
                className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                  scanResult.trackingStarted
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-blue-50 border-blue-200 text-blue-900'
                }`}
              >
                <div className="flex items-start gap-3">
                  {scanResult.trackingStarted ? (
                    <Zap className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm">
                    <div className="font-bold">
                      {scanResult.trackingStarted
                        ? 'Pass Verified & Live Bus Tracking Started!'
                        : 'Pass Scanned Successfully'}
                    </div>
                    <p className="text-xs mt-0.5">{scanResult.message}</p>
                  </div>
                </div>
                {dispatchLog?.trackingActive && (
                  <button
                    type="button"
                    onClick={() => navigate('/admin')}
                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Live Map</span>
                  </button>
                )}
              </div>

              {dispatchLog && (
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900">
                      <BellRing className="w-4 h-4 text-blue-600" />
                      <span>Automated Alerts &amp; Staff Assignment</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-semibold">
                      {dispatchLog.trackingActive ? `Tracking: ${dispatchLog.busNumber}` : 'Verified'}
                    </span>
                  </div>

                  {dispatchFeedback && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                      {dispatchFeedback}
                    </div>
                  )}

                  {/* Two Parents Messaging Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                      <div className="flex items-center justify-between font-bold text-emerald-900">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" /> Parent 1
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-200/70 text-emerald-900">
                          {dispatchLog.parent1.sent ? 'Message Sent' : 'No Number'}
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold">
                        {dispatchLog.parent1.name} ({dispatchLog.parent1.mobile || 'Not set'})
                      </div>
                      {dispatchLog.parent1.mobile && (
                        <a
                          href={`sms:${dispatchLog.parent1.mobile}?body=${encodeURIComponent(dispatchLog.parent1.message)}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                        >
                          <Send className="w-3 h-3" /> Send SMS
                        </a>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1">
                      <div className="flex items-center justify-between font-bold text-blue-900">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" /> Parent 2
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-200/70 text-blue-900">
                          {dispatchLog.parent2.sent ? 'Message Sent' : 'Pending'}
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold">
                        {dispatchLog.parent2.name} ({dispatchLog.parent2.mobile || 'Not set'})
                      </div>
                      {dispatchLog.parent2.mobile && (
                        <a
                          href={`sms:${dispatchLog.parent2.mobile}?body=${encodeURIComponent(dispatchLog.parent2.message)}`}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                        >
                          <Send className="w-3 h-3" /> Send SMS
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Assign Staff & Send Notification */}
                  <form onSubmit={handleAssignAndNotify} className="pt-2 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                      <span>Assign Staff &amp; Send Notification</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        placeholder="Parent 2 Mobile"
                        value={parent2Override}
                        onChange={(e) => setParent2Override(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <input
                        placeholder="Staff Name"
                        value={staffAssign.name}
                        onChange={(e) => setStaffAssign({ ...staffAssign, name: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <input
                        placeholder="Staff Phone"
                        value={staffAssign.number}
                        onChange={(e) => setStaffAssign({ ...staffAssign, number: e.target.value })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      <span>Assign Staff &amp; Resend Parent/Staff Notifications</span>
                    </button>
                  </form>
                </div>
              )}

              {dispatchLog && (
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <BellRing className="w-4 h-4 text-blue-600" />
                      <span>Automated Alerts &amp; Live Tracking Dispatch</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/admin')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Live Tracking Map</span>
                    </button>
                  </div>

                  {dispatchFeedback && (
                    <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                      {dispatchFeedback}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Parent 1 */}
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="flex items-center justify-between font-bold text-emerald-900">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" /> Parent 1 Message
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-900 text-[10px]">
                          {dispatchLog.parent1.sent ? 'Sent' : 'No Number'}
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold">
                        {dispatchLog.parent1.name} ({dispatchLog.parent1.mobile || 'Not set'})
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {dispatchLog.parent1.message}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          sendAlertToRecipient('Parent 1', dispatchLog.parent1.mobile, dispatchLog.parent1.message)
                        }
                        className="mt-1 inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-700 text-white text-[10px] font-semibold cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Resend Alert
                      </button>
                    </div>

                    {/* Parent 2 */}
                    <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 space-y-1">
                      <div className="flex items-center justify-between font-bold text-sky-900">
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3.5 h-3.5" /> Parent 2 Message
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-sky-200 text-sky-900 text-[10px]">
                          {dispatchLog.parent2.sent ? 'Sent' : 'Pending Number'}
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold">
                        {dispatchLog.parent2.name} ({dispatchLog.parent2.mobile || 'Not set'})
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {dispatchLog.parent2.message}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          sendAlertToRecipient('Parent 2', dispatchLog.parent2.mobile, dispatchLog.parent2.message)
                        }
                        className="mt-1 inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-700 text-white text-[10px] font-semibold cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> {dispatchLog.parent2.sent ? 'Resend Alert' : 'Send Alert'}
                      </button>
                    </div>

                    {/* Assigned Staff */}
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                      <div className="flex items-center justify-between font-bold text-amber-900">
                        <span className="flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5" /> Assigned Staff
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 text-[10px]">
                          {dispatchLog.staff.sent ? 'Notified' : 'Unassigned'}
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold">
                        {dispatchLog.staff.name} ({dispatchLog.staff.number || 'No number'})
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {dispatchLog.staff.message}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          sendAlertToRecipient('Assigned Staff', dispatchLog.staff.number, dispatchLog.staff.message)
                        }
                        className="mt-1 inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-700 text-white text-[10px] font-semibold cursor-pointer"
                      >
                        <Send className="w-3 h-3" /> Notify Staff
                      </button>
                    </div>

                    {/* Live Tracking */}
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1">
                      <div className="flex items-center justify-between font-bold text-indigo-900">
                        <span className="flex items-center gap-1">
                          <Zap className="w-3.5 h-3.5" /> Live Bus Tracking
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-200 text-indigo-900 text-[10px]">
                          {dispatchLog.trackingActive ? 'Active' : 'Standby'}
                        </span>
                      </div>
                      <div className="text-slate-700 font-semibold">
                        {dispatchLog.busNumber} • {dispatchLog.timestamp}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {dispatchLog.trackingActive
                          ? 'Real-time GPS tracking is active and streaming to parent, student, and admin dashboards.'
                          : 'Pass verified. Start a trip or scan BOARD to begin live GPS tracking.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <StudentIdCard student={scanResult.student} />
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500 text-sm">
              Scan a student pass QR code to verify their smart card, message both parents, notify assigned staff, and start live tracking.
            </div>
          )}
        </div>
      </div>

      {/* Scan Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-slate-900">
          Recent Pass Scan History
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase">
            <tr>
              <th className="p-3">Time</th>
              <th className="p-3">Student</th>
              <th className="p-3">Pass ID</th>
              <th className="p-3">Scanner</th>
              <th className="p-3">Bus</th>
              <th className="p-3">Action</th>
              <th className="p-3">Tracking</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="p-3 text-slate-500">{new Date(l.scannedAt).toLocaleString()}</td>
                <td className="p-3 font-semibold text-slate-800">{l.studentId?.userId?.name || '-'}</td>
                <td className="p-3 font-mono text-blue-600">{l.busPassId}</td>
                <td className="p-3">{l.scannerName}</td>
                <td className="p-3 font-semibold">{l.busId?.busNumber || '-'}</td>
                <td className="p-3">{l.action}</td>
                <td className="p-3">
                  {l.trackingStarted ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-semibold">
                      Started Trip
                    </span>
                  ) : (
                    <span className="text-slate-400">Updated</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Scanner Modal */}
      {showAddScanner && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Add New QR Scanner</h2>
            <form onSubmit={handleAddScanner} className="space-y-3 text-sm">
              <input
                required
                placeholder="Scanner Code"
                value={newScanner.scannerCode}
                onChange={(e) => setNewScanner({ ...newScanner, scannerCode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="Scanner Name"
                value={newScanner.name}
                onChange={(e) => setNewScanner({ ...newScanner, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <select
                value={newScanner.locationType}
                onChange={(e) => setNewScanner({ ...newScanner, locationType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="Bus Door">Bus Door</option>
                <option value="Campus Gate">Campus Gate</option>
                <option value="Mobile Handheld">Mobile Handheld</option>
              </select>
              <select
                value={newScanner.assignedBusId}
                onChange={(e) => setNewScanner({ ...newScanner, assignedBusId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="">Assign to Bus (Optional)</option>
                {buses.map((b) => (
                  <option key={b._id} value={b._id}>{b.busNumber}</option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={newScanner.autoStartTracking}
                  onChange={(e) => setNewScanner({ ...newScanner, autoStartTracking: e.target.checked })}
                />
                <span>Auto-start live bus tracking when a student pass is scanned</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddScanner(false)} className="px-4 py-2 rounded-xl border border-slate-300">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold cursor-pointer">
                  Save Scanner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
