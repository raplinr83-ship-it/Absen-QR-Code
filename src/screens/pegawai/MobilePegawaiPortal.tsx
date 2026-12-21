import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { pageVariants } from '../../components/motion';
import { useAttendance } from '../../context/AttendanceContext';
import { PegawaiScreen } from '../../types';
import { LoginPegawaiScreen } from './LoginPegawaiScreen';
import { ProfilGuruScreen } from './ProfilGuruScreen';
import { RiwayatAbsensiScreen } from './RiwayatAbsensiScreen';
import { ScanBerhasilScreen } from './ScanBerhasilScreen';
import { ScannerQrScreen } from './ScannerQrScreen';

export function MobilePegawaiPortal() {
  const { currentUser, logoutEmployee } = useAttendance();
  const [screen, setScreen] = useState<PegawaiScreen>(() =>
    currentUser ? 'scanner' : 'login'
  );

  useEffect(() => {
    if (!currentUser && screen !== 'login') {
      setScreen('login');
    }
  }, [currentUser, screen]);

  const handleLogout = () => {
    logoutEmployee();
    setScreen('login');
  };

  return (
    <div className="min-h-[calc(100vh-56px)] lg:min-h-screen bg-light-background text-light-on-background">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={screen}
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          {screen === 'login' && (
            <LoginPegawaiScreen onLoginSuccess={() => setScreen('scanner')} />
          )}
          {screen === 'scanner' && (
            <ScannerQrScreen
              onNavigate={setScreen}
              onScanSuccess={() => setScreen('scan-berhasil')}
            />
          )}
          {screen === 'scan-berhasil' && (
            <ScanBerhasilScreen onNavigate={setScreen} />
          )}
          {screen === 'riwayat' && <RiwayatAbsensiScreen onNavigate={setScreen} />}
          {screen === 'profil' && (
            <ProfilGuruScreen onNavigate={setScreen} onLogout={handleLogout} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
