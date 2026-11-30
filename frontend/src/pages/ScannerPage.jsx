import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { QrCode, Plus, Camera, CameraOff, Zap, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';
import StudentIdCard from '../components/StudentIdCard';

export default function ScannerPage() {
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
    try {
      const res = await api.post('/scanners/scan', {
        passCode: code,
        scannerId: selectedScanner || null,
        action,
        autoStartTracking: true,
      });
      setScanResult(res.data);
      setPassCode('');
      loadData();
    } catch (err) {
      setScanError(err.response?.data?.message || 'Scan failed');
    }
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
      setScanError('Camera unavailable on this device. Use Quick Pass Input or click a Student Pass below.');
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
            Add scanners, scan student bus pass QR codes, and auto-start live bus tracking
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
              placeholder="Enter or scan Pass ID (e.g. PASS-22CSE001)"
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

          {/* Quick Test Chips */}
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-2">
              Quick Simulate Scan (Click a Student Pass):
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
        </div>

        {/* Scan Result */}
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
                className={`p-4 rounded-2xl border flex items-start gap-3 ${
                  scanResult.trackingStarted
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-blue-50 border-blue-200 text-blue-900'
                }`}
              >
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
              <StudentIdCard student={scanResult.student} />
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-slate-500 text-sm">
              Scan a student pass QR code to verify their ID card, notify parent/staff contacts, and start live tracking.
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
                placeholder="Scanner Code (e.g. SCN-BUS03-DOOR)"
                value={newScanner.scannerCode}
                onChange={(e) => setNewScanner({ ...newScanner, scannerCode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                required
                placeholder="Scanner Name (e.g. Bus 03 Front Door)"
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
