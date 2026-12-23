import { useState, useEffect } from 'react'
import type { Role, Page, HRISNotification } from '../types'
import { supabase } from '../lib/supabase'
import { getInitials, getAvatarColor } from '../lib/avatarUtils'
import { useCompanySettings } from '../hooks/useCompanySettings'
import {
  requestNotificationPermission,
  sendLocalNotification,
  runRoutineReminders,
  getStaffConfirmationStatus,
  checkAndNotifyUnclockedStaff,
} from '../lib/pushNotification'
import { checkAndAutoClockOut } from '../lib/attendanceAutoClockout'
import { getUserWorkspaces } from '../lib/workspaceManager'

interface LayoutProps {
  role: Role
  authenticatedRole?: Role
  page: Page
  userName?: string
  userPhoto?: string
  userEmail?: string
  onNavigate: (p: Page) => void
  onRoleChange: (r: Role) => void
  onToggleEmployeeView?: () => void
  onLogout: () => void
  onSelectStaff?: (id: string | null) => void
  onSelectPayslip?: (id: string) => void
  children: React.ReactNode
}

interface NavItem {
  label: string
  page: Page
  icon: React.ReactNode
}

function IconGrid() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  )
}
function IconUsers() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  )
}
function IconSettings() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.07 4.93l-1.41 1.41M4.93 4.93l1.41 1.41M4.93 19.07l1.41-1.41M19.07 19.07l-1.41-1.41M12 2v2M12 20v2M2 12h2M20 12h2"/>
    </svg>
  )
}
function IconList() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  )
}
function IconUserPlus() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/>
      <line x1="23" y1="11" x2="17" y2="11"/>
    </svg>
  )
}
function IconIdCard() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2"/>
      <circle cx="8" cy="12" r="2"/>
      <path d="M14 9h4M14 12h4M14 15h4"/>
    </svg>
  )
}
function IconDollar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  )
}
function IconFileText() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  )
}
function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )
}
function IconBell() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>
  )
}
function IconChevronRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  )
}
function IconShield() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
    </svg>
  )
}
function IconFlag() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
      <line x1="4" y1="22" x2="4" y2="15"/>
    </svg>
  )
}
function IconBarChart() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
    </svg>
  )
}
function IconCalendar() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>
  )
}
function IconUmbrella() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"/>
    </svg>
  )
}
function IconSliders() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/>
      <line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>
      <line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/>
      <line x1="17" y1="16" x2="23" y2="16"/>
    </svg>
  )
}
function IconPercent() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="5" x2="5" y2="19"/>
      <circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>
    </svg>
  )
}
function IconClipboardCheck() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
      <rect x="9" y="3" width="6" height="4" rx="1"/>
      <path d="M9 14l2 2 4-4"/>
    </svg>
  )
}
function IconUser() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  )
}
function IconBriefcase() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  )
}
function IconCheckSquare() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 11 12 14 22 4"/>
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
    </svg>
  )
}
function IconActivity() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
    </svg>
  )
}

function navForRole(role: Role): { section?: string; items: NavItem[]; collapsible?: boolean; icon?: React.ReactNode }[] {
  switch (role) {
    case 'superadmin':
      return [
        { items: [{ label: 'Dashboard', page: 'sa-dashboard', icon: <IconGrid /> }] },
        {
          section: 'Workspace', items: [
            { label: 'Workspaces & Hub', page: 'sa-workspace', icon: <IconBriefcase /> },
            { label: 'Task Management', page: 'sa-tasks', icon: <IconCheckSquare /> },
            { label: 'Task Calendar', page: 'sa-calendar', icon: <IconCalendar /> },
          ],
        },
        {
          section: 'Management', items: [
            { label: 'User Management', page: 'sa-users', icon: <IconUsers /> },
            { label: 'Appraisal Framework', page: 'sa-appraisals', icon: <IconClipboardCheck /> },
            { label: 'System Settings', page: 'sa-settings', icon: <IconSettings /> },
          ],
        },
        {
          section: 'Payroll Config', items: [
            { label: 'Salary Defaults', page: 'sa-salary-defaults', icon: <IconSliders /> },
            { label: 'Tax Bands (PAYE)', page: 'sa-tax-bands', icon: <IconPercent /> },
          ],
        },
        {
          section: 'Oversight', items: [
            { label: 'Audit Log', page: 'sa-audit', icon: <IconList /> },
          ],
        },
        { section: 'OTHER ROLES', items: [] },
        {
          section: 'Human Resource', collapsible: true, icon: <IconUsers />, items: [
            { label: 'Staff Directory', page: 'hr-directory', icon: <IconUsers /> },
            { label: 'Add Staff', page: 'hr-add-staff', icon: <IconUserPlus /> },
            { label: 'ID Card Generator', page: 'hr-id-cards', icon: <IconIdCard /> },
            { label: 'Daily Attendance', page: 'hr-attendance-daily', icon: <IconCalendar /> },
            { label: 'Monthly Summary', page: 'hr-attendance-summary', icon: <IconBarChart /> },
            { label: 'Public Holidays', page: 'hr-holidays', icon: <IconCalendar /> },
            { label: 'Leave Management', page: 'hr-leave-mgmt', icon: <IconUmbrella /> },
            { label: 'Appraisal Cycles', page: 'hr-appraisal-cycles', icon: <IconCalendar /> },
            { label: 'Appraisal Form', page: 'hr-appraisal-form', icon: <IconClipboardCheck /> },
            { label: 'Appraisal Summary', page: 'hr-appraisal-summary', icon: <IconBarChart /> },
          ],
        },
        {
          section: 'Finance', collapsible: true, icon: <IconDollar />, items: [
            { label: 'Payroll Run', page: 'ac-payroll', icon: <IconDollar /> },
            { label: 'Payslips', page: 'ac-payslip', icon: <IconFileText /> },
            { label: 'Tax Remittance', page: 'ac-tax-remittance', icon: <IconPercent /> },
            { label: 'Financial Reports', page: 'ac-reports', icon: <IconBarChart /> },
          ],
        },
        {
          section: 'Auditing', collapsible: true, icon: <IconShield />, items: [
            { label: 'Audit Trail', page: 'au-audit', icon: <IconList /> },
            { label: 'Flags & Comments', page: 'au-flags', icon: <IconFlag /> },
            { label: 'Compliance Reports', page: 'au-compliance', icon: <IconShield /> },
          ],
        },
      ]
    case 'hr':
      return [
        { items: [{ label: 'Dashboard', page: 'hr-dashboard', icon: <IconGrid /> }] },
        {
          section: 'Workspace', items: [
            { label: 'Workspaces & Hub', page: 'hr-workspace', icon: <IconBriefcase /> },
            { label: 'Task Board', page: 'hr-tasks', icon: <IconCheckSquare /> },
            { label: 'Task Calendar', page: 'hr-calendar', icon: <IconCalendar /> },
            { label: 'Team Monitoring', page: 'hr-team-monitoring', icon: <IconActivity /> },
          ],
        },
        {
          section: 'Staff', items: [
            { label: 'Staff Directory', page: 'hr-directory', icon: <IconUsers /> },
            { label: 'Add Staff', page: 'hr-add-staff', icon: <IconUserPlus /> },
            { label: 'ID Card Generator', page: 'hr-id-cards', icon: <IconIdCard /> },
          ],
        },
        {
          section: 'Attendance & Holidays', items: [
            { label: 'Daily Attendance', page: 'hr-attendance-daily', icon: <IconCalendar /> },
            { label: 'Monthly Summary', page: 'hr-attendance-summary', icon: <IconBarChart /> },
            { label: 'Public Holidays', page: 'hr-holidays', icon: <IconCalendar /> },
          ],
        },
        {
          section: 'Leave', items: [
            { label: 'Leave Management', page: 'hr-leave-mgmt', icon: <IconUmbrella /> },
          ],
        },
        {
          section: 'Performance', items: [
            { label: 'Appraisal Cycles', page: 'hr-appraisal-cycles', icon: <IconCalendar /> },
            { label: 'Appraisal Form', page: 'hr-appraisal-form', icon: <IconClipboardCheck /> },
            { label: 'Final Summary', page: 'hr-appraisal-summary', icon: <IconBarChart /> },
          ],
        },
      ]
    case 'accountant':
      return [
        { items: [{ label: 'Dashboard', page: 'ac-dashboard', icon: <IconGrid /> }] },
        {
          section: 'Payroll', items: [
            { label: 'Payroll Run', page: 'ac-payroll', icon: <IconDollar /> },
            { label: 'Payslips', page: 'ac-payslip', icon: <IconFileText /> },
            { label: 'Tax Remittance', page: 'ac-tax-remittance', icon: <IconPercent /> },
            { label: 'Reports', page: 'ac-reports', icon: <IconBarChart /> },
          ],
        },
      ]
    case 'auditor':
      return [
        { items: [{ label: 'Dashboard', page: 'au-dashboard', icon: <IconGrid /> }] },
        {
          section: 'Audit', items: [
            { label: 'Audit Trail', page: 'au-audit', icon: <IconList /> },
            { label: 'Flags & Comments', page: 'au-flags', icon: <IconFlag /> },
            { label: 'Compliance Reports', page: 'au-compliance', icon: <IconShield /> },
          ],
        },
      ]
    case 'staff':
      return [
        { items: [{ label: 'My Dashboard', page: 'st-dashboard', icon: <IconGrid /> }] },
        {
          section: 'Workspace', items: [
            { label: 'Team Hub & Chat', page: 'st-workspace', icon: <IconBriefcase /> },
            { label: 'My Tasks & Sprints', page: 'st-tasks', icon: <IconCheckSquare /> },
            { label: 'Task Calendar', page: 'st-calendar', icon: <IconCalendar /> },
          ],
        },
        {
          section: 'My Records', items: [
            { label: 'My Profile', page: 'st-profile', icon: <IconUser /> },
            { label: 'My Payslips', page: 'st-payslips', icon: <IconFileText /> },
            { label: 'My ID Card', page: 'st-id-card', icon: <IconIdCard /> },
          ],
        },
        {
          section: 'Time & Leave', items: [
            { label: 'My Attendance', page: 'st-attendance', icon: <IconCalendar /> },
            { label: 'My Leave', page: 'st-leave', icon: <IconUmbrella /> },
          ],
        },
        {
          section: 'Performance', items: [
            { label: 'My Appraisal', page: 'st-appraisal', icon: <IconClipboardCheck /> },
          ],
        },
      ]
  }
}

const roleLabels: Record<Role, string> = {
  superadmin: 'Super Admin',
  hr: 'HR Manager',
  accountant: 'Accountant',
  auditor: 'Auditor',
  staff: 'Staff',
}

const roleBadgeColors: Record<Role, string> = {
  superadmin: 'bg-purple-100 text-purple-700',
  hr: 'bg-blue-100 text-blue-700',
  accountant: 'bg-emerald-100 text-emerald-700',
  auditor: 'bg-amber-100 text-amber-700',
  staff: 'bg-slate-100 text-slate-600',
}

export default function Layout({ 
  role, 
  authenticatedRole,
  page, 
  userName,
  userPhoto,
  userEmail,
  onNavigate, 
  onRoleChange, 
  onToggleEmployeeView,
  onLogout, 
  onSelectStaff, 
  onSelectPayslip, 
  children 
}: LayoutProps) {
  const { settings: companySettings } = useCompanySettings()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<{ id: string; icon: React.ReactNode; primary: string; secondary: string; category: string; onClick: () => void }[]>([])
  const [notifs, setNotifs] = useState<HRISNotification[]>([])
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(() => typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied')
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({})
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; photo: string | null } | null>(
    userName ? { name: userName, email: userEmail || '', photo: userPhoto || null } : null
  )

  useEffect(() => {
    if (userName) {
      setCurrentUser(prev => ({
        name: userName,
        email: userEmail || prev?.email || '',
        photo: userPhoto !== undefined ? userPhoto : prev?.photo || null,
      }))
    }
  }, [userName, userPhoto, userEmail])
  
  // PWA Installation & Device Standalone Detection
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)

  useEffect(() => {
    // Check if running in standalone mode (installed PWA)
    const checkStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true
    setIsStandalone(checkStandalone)

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      // Only show banner if not already dismissed in this session
      const dismissed = sessionStorage.getItem('pwa_install_dismissed')
      if (!dismissed) {
        setShowInstallBanner(true)
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
  }, [])

  const handleInstallApp = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setShowInstallBanner(false)
      setDeferredPrompt(null)
    }
  }

  const handleSendTestNotification = async () => {
    try {
      const perm = await requestNotificationPermission()
      setNotifPermission(perm)
      if (perm !== 'granted') {
        alert('Please allow notification permissions in your browser address bar/settings to receive push alerts.')
        return
      }
      await sendLocalNotification({
        title: '✅ HRIS Notification Test',
        body: 'Push notifications are active and working properly on your device!',
        tag: `test-notif-${Date.now()}`,
        url: window.location.href,
      })
    } catch (err) {
      console.error('Failed to trigger test notification:', err)
    }
  }

  const navSections = navForRole(role)
  const unreadCount = notifs.filter(n => !n.read).length

  useEffect(() => {
    const activeSection = navSections.find(s => s.items.some(i => i.page === page))
    if (activeSection?.section && activeSection.collapsible) {
      setOpenSections(prev => ({ ...prev, [activeSection.section!]: true }))
    }
  }, [page])

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        let pName = ''
        let pEmail = user.email || ''
        let pPhoto: string | null = null

        // 1. Try profiles by auth user ID
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, email, photo_url')
          .eq('id', user.id)
          .maybeSingle()

        if (profile?.full_name) {
          pName = profile.full_name
          pEmail = profile.email || pEmail
          pPhoto = profile.photo_url || null
        } else {
          // 2. Try profiles by email
          if (user.email) {
            const { data: pEmailRow } = await supabase
              .from('profiles')
              .select('full_name, email, photo_url')
              .ilike('email', user.email)
              .maybeSingle()
            if (pEmailRow?.full_name) {
              pName = pEmailRow.full_name
              pEmail = pEmailRow.email || pEmail
              pPhoto = pEmailRow.photo_url || null
            }
          }

          // 3. Try staff table
          if (!pName) {
            const { data: staffRow } = await supabase
              .from('staff')
              .select('id, full_name, email, photo_url, avatar_url')
              .or(`profile_id.eq.${user.id},email.ilike.${user.email || ''},id.eq.${user.id}`)
              .maybeSingle()
            if (staffRow?.full_name) {
              pName = staffRow.full_name
              pEmail = staffRow.email || pEmail
              pPhoto = staffRow.photo_url || staffRow.avatar_url || null
            }
          }
        }

        // 4. Props or metadata fallback
        if (!pName) {
          pName = userName || user.user_metadata?.full_name || (user.email ? user.email.split('@')[0] : 'User')
        }
        if (!pPhoto && userPhoto) {
          pPhoto = userPhoto
        }

        setCurrentUser({
          name: pName,
          email: pEmail,
          photo: pPhoto,
        })
      } catch (err) {
        console.error('Error fetching current user:', err)
        if (userName) {
          setCurrentUser({
            name: userName,
            email: userEmail || '',
            photo: userPhoto || null,
          })
        }
      }
    }

    fetchCurrentUser()
  }, [page, userName, userPhoto, userEmail])

  useEffect(() => {
    const fetchNotifications = async () => {
      const items: HRISNotification[] = []
      try {
        if (role === 'hr' || role === 'superadmin') {
          const { data: leaves } = await supabase
            .from('leave_requests')
            .select('id, start_date, end_date, created_at, staff(full_name), leave_types(name)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false })
            .limit(10)
          ;(leaves || []).forEach((l: any) => {
            items.push({
              id: `leave-${l.id}`,
              title: 'Leave request pending',
              message: `${l.staff?.full_name || 'A staff member'} requested ${l.leave_types?.name || 'leave'} (${l.start_date} to ${l.end_date})`,
              timestamp: new Date(l.created_at).toLocaleDateString(),
              type: 'warning',
              read: false,
            })
          })

          const { data: overtimePending } = await supabase
            .from('attendance_records')
            .select('id, attendance_date, overtime_hours, on_site, created_at, staff(full_name)')
            .eq('overtime_approval', 'pending')
            .order('created_at', { ascending: false })
            .limit(10)
          ;(overtimePending || []).forEach((a: any) => {
            items.push({
              id: `ot-${a.id}`,
              title: 'Overtime awaiting approval',
              message: `${a.staff?.full_name || 'A staff member'} logged ${a.overtime_hours || 0}h OT on ${a.attendance_date}${a.on_site ? ' (on-site)' : ''}`,
              timestamp: new Date(a.created_at).toLocaleDateString(),
              type: 'warning',
              read: false,
            })
          })

          // Check Staff 3-Month Confirmation Milestone
          const { data: staffDirectory } = await supabase
            .from('staff')
            .select('id, full_name, staff_code, date_employed, created_at, job_title')
            .eq('status', 'active')

          const dueConfirmations: Array<{ id: string; name: string; staffCode: string; daysRemaining: number }> = []
          ;(staffDirectory || []).forEach((st: any) => {
            const empDate = st.date_employed || (st.created_at ? st.created_at.split('T')[0] : null)
            const conf = getStaffConfirmationStatus(empDate)
            if (conf && conf.isDueForConfirmation) {
              dueConfirmations.push({
                id: st.id,
                name: st.full_name,
                staffCode: st.staff_code,
                daysRemaining: conf.daysRemaining
              })

              items.push({
                id: `conf-${st.id}`,
                title: conf.isOverdue ? 'Staff Confirmation Overdue' : 'Staff Confirmation Due (3 Months)',
                message: `${st.full_name} (${st.staff_code}) is ${conf.isOverdue ? `overdue by ${Math.abs(conf.daysRemaining)} days` : `due for confirmation in ${conf.daysRemaining} days`} (Target: ${conf.confirmationDueDate}).`,
                timestamp: conf.confirmationDueDate,
                type: conf.isOverdue ? 'error' : 'warning',
                read: false,
              })
            }
          })
          localStorage.setItem('hris_staff_confirmations_due', JSON.stringify(dueConfirmations))

          // Check unclocked staff alert for 12:00 PM and 3:00 PM reminder (working days only)
          try {
            const unclockedRes = await checkAndNotifyUnclockedStaff(role, (companySettings as any)?.custom_holidays || [])
            if (unclockedRes && unclockedRes.hasUnclocked && unclockedRes.window) {
              const isMorning = unclockedRes.window === 'morning'
              const isRepeat = unclockedRes.window === '3pm'
              items.unshift({
                id: `unclocked-${unclockedRes.window}-${unclockedRes.todayStr}`,
                title: isMorning ? '📋 Morning Attendance: Yet to Clock In' : isRepeat ? '⏰ 3:00 PM Reminder: Unclocked Staff' : '⏰ 12:00 PM Alert: Unclocked Staff',
                message: `${unclockedRes.count} staff member${unclockedRes.count > 1 ? 's' : ''} ${
                  isRepeat ? 'still have not clocked in for work today' : 'have not clocked in for work today'
                }: ${unclockedRes.namesSummary}. Tap to inspect today's presence roster.`,
                timestamp: isMorning ? 'Today, Morning' : isRepeat ? 'Today, 3:00 PM' : 'Today, 12:00 PM',
                type: isMorning ? 'info' : 'warning',
                read: false,
                navigateTo: 'hr-attendance-daily',
                source: 'system',
              })
            }
          } catch (e) {
            console.warn('Unclocked staff notification check error:', e)
          }
        }

        if (role === 'accountant' || role === 'superadmin') {
          const { data: remittances } = await supabase
            .from('tax_remittances')
            .select('id, tax_type, created_at, payroll_periods(period_label)')
            .eq('status', 'pending')
            .order('created_at', { ascending: false })
            .limit(10)
          ;(remittances || []).forEach((r: any) => {
            items.push({
              id: `remit-${r.id}`,
              title: 'Remittance pending',
              message: `${(r.tax_type || 'Tax').toUpperCase()} for ${r.payroll_periods?.period_label || 'a period'} not yet remitted`,
              timestamp: new Date(r.created_at).toLocaleDateString(),
              type: 'warning',
              read: false,
            })
          })
        }

        if (role === 'auditor' || role === 'superadmin') {
          const { data: flags } = await supabase
            .from('audit_flags')
            .select('id, comment, created_at, audit_log(action, entity, actor_name)')
            .eq('status', 'open')
            .order('created_at', { ascending: false })
            .limit(10)
          ;(flags || []).forEach((f: any) => {
            items.push({
              id: `flag-${f.id}`,
              title: 'Open flag needs review',
              message: f.comment || `Flagged entry: ${f.audit_log?.action || ''} on ${f.audit_log?.entity || ''}`,
              timestamp: new Date(f.created_at).toLocaleDateString(),
              type: 'error',
              read: false,
            })
          })
        }

        if (role === 'staff') {
          const { data: { user } } = await supabase.auth.getUser()
          if (user) {
            const { data: staffRow } = await supabase
              .from('staff')
              .select('id')
              .eq('profile_id', user.id)
              .maybeSingle()
            if (staffRow) {
              // Fetch date_employed
              const { data: stDetail } = await supabase
                .from('staff')
                .select('id, full_name, date_employed')
                .eq('id', staffRow.id)
                .maybeSingle()

              if (stDetail?.date_employed) {
                const conf = getStaffConfirmationStatus(stDetail.date_employed)
                if (conf && conf.isDueForConfirmation) {
                  localStorage.setItem('hris_self_confirmation_due', 'true')
                  items.push({
                    id: `self-conf-${stDetail.id}`,
                    title: conf.isOverdue ? 'Employment Confirmation Review Overdue' : 'Employment Confirmation Milestone (3 Months)',
                    message: conf.isOverdue
                      ? `Your 3-month probation period ended on ${conf.confirmationDueDate}. Please reach out to HR for your official confirmation letter.`
                      : `You have reached your 3-month employment confirmation milestone (${conf.daysRemaining} days remaining, Target: ${conf.confirmationDueDate}).`,
                    timestamp: conf.confirmationDueDate,
                    type: 'info',
                    read: false,
                  })
                } else {
                  localStorage.setItem('hris_self_confirmation_due', 'false')
                }
              }

              const { data: myLeaves } = await supabase
                .from('leave_requests')
                .select('id, start_date, end_date, created_at, leave_types(name)')
                .eq('staff_id', staffRow.id)
                .eq('status', 'pending')
                .order('created_at', { ascending: false })
                .limit(10)
              ;(myLeaves || []).forEach((l: any) => {
                items.push({
                  id: `myleave-${l.id}`,
                  title: 'Your leave request is pending',
                  message: `${l.leave_types?.name || 'Leave'} request (${l.start_date} to ${l.end_date}) awaiting approval`,
                  timestamp: new Date(l.created_at).toLocaleDateString(),
                  type: 'info',
                  read: false,
                })
              })

              // Fetch workspace tasks assigned to this staff member
              try {
                const { data: myTasks } = await supabase
                  .from('tasks')
                  .select('id, title, priority, due_date, status, created_at')
                  .eq('assignee_id', staffRow.id)
                  .neq('status', 'done')
                  .order('created_at', { ascending: false })
                  .limit(10)
                ;(myTasks || []).forEach((t: any) => {
                  items.push({
                    id: `wstask-${t.id}`,
                    title: t.priority === 'urgent' ? '🔥 Urgent Task Assigned' : '📋 Task Assigned to You',
                    message: `"${t.title}"${t.due_date ? ` (Due: ${t.due_date})` : ''}`,
                    timestamp: t.due_date || new Date(t.created_at).toLocaleDateString(),
                    type: t.priority === 'urgent' ? 'error' : 'info',
                    read: false,
                    source: 'workspace',
                    navigateTo: 'st-workspace',
                  })
                  const taskNotifKey = `hris_pushed_task_${t.id}`
                  if (!localStorage.getItem(taskNotifKey)) {
                    sendLocalNotification({
                      title: t.priority === 'urgent' ? '🔥 Urgent Task Assigned' : '📋 Task Assigned to You',
                      body: `"${t.title}"${t.due_date ? ` (Due: ${t.due_date})` : ''}`,
                      tag: `task-${t.id}`,
                      url: '/#st-workspace',
                    })
                    localStorage.setItem(taskNotifKey, 'true')
                  }
                })
              } catch (taskErr) {
                console.warn('Workspace tasks notification error:', taskErr)
              }
            }
          }
        }

        // Workspace Urgent Tasks for Admin/HR
        if (role === 'superadmin' || role === 'hr') {
          try {
            const { data: urgentTasks } = await supabase
              .from('tasks')
              .select('id, title, priority, due_date, status, created_at')
              .eq('priority', 'urgent')
              .neq('status', 'done')
              .order('created_at', { ascending: false })
              .limit(5)
            ;(urgentTasks || []).forEach((t: any) => {
              if (!items.some(x => x.id === `wstask-${t.id}`)) {
                items.push({
                  id: `urgent-task-${t.id}`,
                  title: '🔥 Urgent Workspace Task Pending',
                  message: `"${t.title}"${t.due_date ? ` (Due: ${t.due_date})` : ''}`,
                  timestamp: t.due_date || new Date(t.created_at).toLocaleDateString(),
                  type: 'error',
                  read: false,
                  source: 'task',
                  navigateTo: 'sa-workspace' as any,
                })
              }
            })
          } catch (e) {}
        }

        // ── Workspace Tasks & @Mentions Notifications (All Roles) ───────────
        try {
          const { data: { user: authUser } } = await supabase.auth.getUser()
          let currentStaffId: string | null = null
          if (authUser) {
            const { data: sRow } = await supabase
              .from('staff').select('id, full_name').eq('profile_id', authUser.id).maybeSingle()
            currentStaffId = sRow?.id || null

            // If user is not staff role (e.g. HR or Superadmin assigned a task), check tasks assigned to them too
            if (currentStaffId && role !== 'staff') {
              const { data: adminTasks } = await supabase
                .from('tasks')
                .select('id, title, priority, due_date, status, created_at')
                .eq('assignee_id', currentStaffId)
                .neq('status', 'done')
                .order('created_at', { ascending: false })
                .limit(5)
              ;(adminTasks || []).forEach((t: any) => {
                if (!items.some(x => x.id === `wstask-${t.id}`)) {
                  items.push({
                    id: `wstask-${t.id}`,
                    title: t.priority === 'urgent' ? '🔥 Urgent Task Assigned' : '📋 Task Assigned to You',
                    message: `"${t.title}"${t.due_date ? ` (Due: ${t.due_date})` : ''}`,
                    timestamp: t.due_date || new Date(t.created_at).toLocaleDateString(),
                    type: t.priority === 'urgent' ? 'error' : 'info',
                    read: false,
                    source: 'workspace',
                    navigateTo: role === 'hr' ? 'hr-workspace' : 'sa-workspace',
                  })
                }
              })
            }

            // Local cache fallback for tasks (ensures instant task notifications even before DB sync)
            if (currentStaffId) {
              try {
                const cachedTasks = JSON.parse(localStorage.getItem('hris_workspace_tasks_cache') || '[]')
                const wsPage: any = role === 'staff' ? 'st-workspace' : role === 'hr' ? 'hr-workspace' : 'sa-workspace'
                cachedTasks
                  .filter((t: any) => (t.assignee_id === currentStaffId || t.assignee?.id === currentStaffId) && t.status !== 'done')
                  .slice(0, 10)
                  .forEach((t: any) => {
                    const tid = `wstask-${t.id}`
                    if (!items.some(x => x.id === tid)) {
                      items.push({
                        id: tid,
                        title: t.priority === 'urgent' ? '🔥 Urgent Task Assigned' : '📋 Task Assigned to You',
                        message: `"${t.title}"${t.due_date ? ` (Due: ${t.due_date})` : ''}`,
                        timestamp: t.due_date || new Date(t.created_at || Date.now()).toLocaleDateString(),
                        type: t.priority === 'urgent' ? 'error' : 'info',
                        read: false,
                        source: 'workspace',
                        navigateTo: wsPage,
                      })
                    }
                  })
              } catch {}
            }

            // ── 1. Chat @Mentions from chat_messages table ──
            const targetMentionIds = [authUser.id, currentStaffId].filter(Boolean) as string[]
            const wsPage: any = role === 'staff' ? 'st-workspace' : role === 'hr' ? 'hr-workspace' : 'sa-workspace'

            for (const mId of targetMentionIds) {
              const { data: mentionMsgs } = await supabase
                .from('chat_messages')
                .select('id, content, sender_id, channel_id, created_at, sender:sender_id(full_name), channel:channel_id(name)')
                .contains('mentions', JSON.stringify([mId]))
                .order('created_at', { ascending: false })
                .limit(10)

              ;(mentionMsgs || []).forEach((m: any) => {
                const msgId = `ws-mention-${m.id}`
                if (!items.some(x => x.id === msgId)) {
                  const senderName = m.sender?.full_name || 'A team member'
                  const channelName = m.channel?.name ? `#${m.channel.name}` : 'workspace chat'
                  const preview = (m.content || '').replace(/\*\*/g, '').replace(/@[\w\s.-]+/g, '').trim().slice(0, 80)
                  items.push({
                    id: msgId,
                    title: `💬 ${senderName} mentioned you in ${channelName}`,
                    message: preview ? `"${preview}${preview.length >= 80 ? '…' : ''}"` : `Tagged you in ${channelName}`,
                    timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                    type: 'info',
                    read: false,
                    source: 'workspace',
                    navigateTo: wsPage,
                  })
                }
              })
            }

            // ── 2. Company & General Announcements ──
            const { data: annMsgs } = await supabase
              .from('chat_messages')
              .select('id, content, sender_id, created_at, sender:sender_id(full_name)')
              .eq('channel_id', 'ch-announcements')
              .order('created_at', { ascending: false })
              .limit(3)

            ;(annMsgs || []).forEach((a: any) => {
              if (a.sender_id !== currentStaffId && !items.some(x => x.id === `ws-ann-${a.id}`)) {
                const senderName = a.sender?.full_name || 'Management'
                const preview = (a.content || '').replace(/\*\*/g, '').trim().slice(0, 80)
                items.push({
                  id: `ws-ann-${a.id}`,
                  title: `📢 Announcement from ${senderName}`,
                  message: `"${preview}${preview.length >= 80 ? '…' : ''}"`,
                  timestamp: new Date(a.created_at).toLocaleDateString(),
                  type: 'info',
                  read: false,
                  source: 'workspace',
                  navigateTo: wsPage,
                })
              }
            })

            // ── 3. Task Completed Notifications (for tasks you created) ──
            if (currentStaffId) {
              const { data: completedTasks } = await supabase
                .from('tasks')
                .select('id, title, completed_at, assignee:assignee_id(full_name)')
                .eq('creator_id', currentStaffId)
                .eq('status', 'done')
                .order('completed_at', { ascending: false })
                .limit(3)

              ;(completedTasks || []).forEach((ct: any) => {
                const ctId = `ws-taskdone-${ct.id}`
                if (!items.some(x => x.id === ctId)) {
                  const assigneeName = ct.assignee?.full_name || 'Team member'
                  items.push({
                    id: ctId,
                    title: '✅ Task Completed',
                    message: `"${ct.title}" was completed by ${assigneeName}`,
                    timestamp: ct.completed_at ? new Date(ct.completed_at).toLocaleDateString() : 'Recently',
                    type: 'success',
                    read: false,
                    source: 'workspace',
                    navigateTo: wsPage,
                  })
                }
              })
            }

            // ── 4. Daily Standup Reminder (if not yet submitted today on weekdays) ──
            const todayDate = new Date().toISOString().split('T')[0]
            const isWeekday = ![0, 6].includes(new Date().getDay())
            if (currentStaffId && isWeekday) {
              const { data: standupRecord } = await supabase
                .from('daily_standups')
                .select('id')
                .eq('staff_id', currentStaffId)
                .eq('standup_date', todayDate)
                .maybeSingle()

              if (!standupRecord && !items.some(x => x.id === `ws-standup-${todayDate}`)) {
                items.push({
                  id: `ws-standup-${todayDate}`,
                  title: '⏱️ Daily Standup Pending',
                  message: 'You have not submitted your daily squad standup update for today.',
                  timestamp: 'Today',
                  type: 'info',
                  read: false,
                  source: 'workspace',
                  navigateTo: wsPage,
                })
              }
            }
          }
        } catch (wsErr) {
          console.warn('[Notif] Workspace task/mention fetch error:', wsErr)
        }

        // Apply read status persisted in localStorage
        try {
          const readIds: string[] = JSON.parse(localStorage.getItem('hris_read_notif_ids') || '[]')
          if (readIds.length > 0) {
            items.forEach(it => {
              if (readIds.includes(it.id)) it.read = true
            })
          }
        } catch {}

        setNotifs(items)
        localStorage.setItem('hris_pending_actions_count', String(items.filter(i => !i.read).length))

        // Trigger routine push reminders & auto clock-out checks
        try {
          const { data: { user } } = await supabase.auth.getUser()
          const currentSId = user ? (localStorage.getItem(`hris_staff_id_${user.id}`) || localStorage.getItem('hris_last_active_staff_id') || user.id) : null
          runRoutineReminders(role, (companySettings as any)?.custom_holidays || [], currentSId)
          if (currentSId) {
            checkAndAutoClockOut(currentSId)
          }
        } catch (e) {}
      } catch (err) {
        console.error('Error fetching notifications:', err)
      }
    }

    fetchNotifications()
    const interval = setInterval(fetchNotifications, 60000) // Periodic 1-minute check for reminders

    // ── Supabase Realtime: instantly surface all workspace events & squad messages ─────────
    let realtimeChannel: any = null
    ;(async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) return

      let staffId: string | null = null
      let userProfileId: string | null = authUser.id
      let currentStaffFullName: string = ''
      let currentStaffCode: string = ''
      let userDept = ''
      try {
        const { data: sRow } = await supabase
          .from('staff')
          .select('id, profile_id, staff_code, full_name, departments(name)')
          .or(`profile_id.eq.${authUser.id},id.eq.${authUser.id}`)
          .maybeSingle()

        let matchedStaff = sRow
        if (!matchedStaff && authUser.email) {
          const { data: byEmail } = await supabase
            .from('staff')
            .select('id, profile_id, staff_code, full_name, departments(name)')
            .ilike('email', authUser.email)
            .maybeSingle()
          matchedStaff = byEmail
        }

        if (matchedStaff) {
          staffId = matchedStaff.id
          if (matchedStaff.profile_id) userProfileId = matchedStaff.profile_id
          currentStaffFullName = matchedStaff.full_name || ''
          currentStaffCode = matchedStaff.staff_code || ''
          userDept = (matchedStaff.departments as any)?.name || ''
        }

        if (!currentStaffFullName) {
          const { data: pRow } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', authUser.id)
            .maybeSingle()
          if (pRow?.full_name) {
            currentStaffFullName = pRow.full_name
          }
        }
      } catch {}

      const wsPage: any = role === 'staff' ? 'st-workspace' : role === 'hr' ? 'hr-workspace' : 'sa-workspace'

      // Preload user's squad memberships and channel information
      const myIds = new Set<string>()
      myIds.add(authUser.id)
      if (staffId) myIds.add(staffId)
      if (userProfileId) myIds.add(userProfileId)
      if (currentStaffCode) myIds.add(currentStaffCode)

      const userTeamIds = new Set<string>()
      const userWsIds = new Set<string>()
      try {
        const uWorkspaces = await getUserWorkspaces(staffId, role, userDept)
        uWorkspaces.forEach(w => userWsIds.add(w.id))

        const queryIds = Array.from(myIds).filter(Boolean)
        if (queryIds.length > 0) {
          const { data: tmData } = await supabase
            .from('team_members')
            .select('team_id')
            .in('staff_id', queryIds)
          tmData?.forEach((m: any) => userTeamIds.add(m.team_id))
        }
      } catch (err) {
        console.warn('Squad membership preload warning:', err)
      }

      // Map channels to teams and membership status
      const channelInfoMap = new Map<string, { channelName: string; teamName: string; isSquadMember: boolean }>()
      const refreshChannelsMap = async () => {
        try {
          const { data: chList } = await supabase
            .from('channels')
            .select('id, name, team_id, teams (id, name, is_private, workspace_id)')
          chList?.forEach((c: any) => {
            const team = c.teams
            const teamId = team?.id || c.team_id
            const teamName = team?.name || 'Squad'
            const wsId = team?.workspace_id

            const isMember = role === 'superadmin' ||
              userTeamIds.has(teamId) ||
              (!team?.is_private && userWsIds.has(wsId)) ||
              c.id === 'ch-announcements'

            channelInfoMap.set(c.id, {
              channelName: c.name,
              teamName: teamName,
              isSquadMember: Boolean(isMember)
            })
          })
        } catch {}
      }
      await refreshChannelsMap()

      // Map staff & profile IDs to real names for friendly notifications
      const senderNameMap = new Map<string, string>()
      try {
        const { data: staffList } = await supabase.from('staff').select('id, profile_id, full_name, staff_code')
        staffList?.forEach((s: any) => {
          if (s.id && s.full_name) senderNameMap.set(s.id, s.full_name)
          if (s.profile_id && s.full_name) senderNameMap.set(s.profile_id, s.full_name)
          if (s.staff_code && s.full_name) senderNameMap.set(s.staff_code, s.full_name)
        })
        const { data: profilesList } = await supabase.from('profiles').select('id, full_name')
        profilesList?.forEach((p: any) => {
          if (p.id && p.full_name && !senderNameMap.has(p.id)) {
            senderNameMap.set(p.id, p.full_name)
          }
        })
      } catch {}

      realtimeChannel = supabase
        .channel('workspace-topbar-realtime')
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'tasks',
        }, (payload: any) => {
          const t = payload.new
          if (!t || (t.assignee_id !== staffId && t.assignee_id !== authUser.id)) return
          const newNotif: HRISNotification = {
            id: `wstask-${t.id}`,
            title: t.priority === 'urgent' ? '🔥 Urgent Task Assigned' : '📋 Task Assigned to You',
            message: `"${t.title}"${t.due_date ? ` (Due: ${t.due_date})` : ''}`,
            timestamp: t.due_date || new Date().toLocaleDateString(),
            type: t.priority === 'urgent' ? 'error' : 'info',
            read: false,
            source: 'workspace',
            navigateTo: wsPage,
          }
          setNotifs(prev => [newNotif, ...prev.filter(x => x.id !== newNotif.id)])
          sendLocalNotification({
            title: newNotif.title,
            body: newNotif.message,
            tag: `wstask-${t.id}`,
            url: `/#${wsPage}`,
          })
        })
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'tasks',
        }, (payload: any) => {
          const t = payload.new
          if (!t || t.status !== 'done' || t.creator_id !== staffId) return
          const newNotif: HRISNotification = {
            id: `ws-taskdone-${t.id}`,
            title: '✅ Task Completed',
            message: `"${t.title}" has been marked completed`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: 'success',
            read: false,
            source: 'workspace',
            navigateTo: wsPage,
          }
          setNotifs(prev => [newNotif, ...prev.filter(x => x.id !== newNotif.id)])
          sendLocalNotification({
            title: newNotif.title,
            body: newNotif.message,
            tag: `ws-taskdone-${t.id}`,
            url: `/#${wsPage}`,
          })
        })
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
        }, async (payload: any) => {
          const msg = payload.new
          if (!msg) return

          // 1. Skip if message was sent by the currently logged-in user
          const isMe = msg.sender_id && myIds.has(msg.sender_id)
          if (isMe) return

          // 2. Resolve sender display name
          const senderName = senderNameMap.get(msg.sender_id) || msg.sender_name || 'Team member'

          // 3. Detect mentions and tags
          const mentionsArray = Array.isArray(msg.mentions) ? msg.mentions : []
          let isTagged = mentionsArray.some((mId: string) => myIds.has(mId))

          // Fallback mention check by text if sender typed @Name or @FirstName
          if (!isTagged && msg.content && currentStaffFullName) {
            const lowerContent = msg.content.toLowerCase()
            const fullNameLower = currentStaffFullName.toLowerCase()
            const firstName = fullNameLower.split(' ')[0]
            if (
              lowerContent.includes(`@${fullNameLower}`) ||
              (firstName.length > 2 && lowerContent.includes(`@${firstName}`)) ||
              (currentStaffCode && lowerContent.includes(`@${currentStaffCode.toLowerCase()}`))
            ) {
              isTagged = true
            }
          }

          // 4. Resolve channel & squad details
          let chInfo = channelInfoMap.get(msg.channel_id)
          if (!chInfo) {
            await refreshChannelsMap()
            chInfo = channelInfoMap.get(msg.channel_id)
          }

          const channelName = chInfo?.channelName || 'general'
          const teamName = chInfo?.teamName || 'Squad'
          const isSquadMember = chInfo ? chInfo.isSquadMember : true

          // CRITICAL: If not explicitly tagged, only notify squad members of this group
          // If explicitly tagged, ALWAYS notify regardless of squad membership caching!
          if (!isTagged && !isSquadMember) return

          // 5. Clean text preview
          const cleanText = (msg.content || '').replace(/\*\*/g, '').replace(/@[\w\s.-]+/g, '').trim()
          const preview = cleanText.length > 80 ? cleanText.slice(0, 80) + '…' : cleanText || 'Sent a message'

          const isAnnouncement = msg.channel_id === 'ch-announcements'

          const notifTitle = isTagged
            ? `💬 ${senderName} mentioned you in #${channelName}`
            : isAnnouncement
            ? `📢 Announcement from ${senderName}`
            : `💬 ${teamName} · #${channelName}`

          const notifBody = `${senderName}: "${preview}"`

          const newNotif: HRISNotification = {
            id: `ws-msg-rt-${msg.id}`,
            title: notifTitle,
            message: notifBody,
            timestamp: new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: isTagged ? 'warning' : 'info',
            read: false,
            source: 'workspace',
            navigateTo: wsPage,
          }

          setNotifs(prev => [newNotif, ...prev.filter(x => x.id !== newNotif.id)])

          // 6. Push native browser/device notification
          sendLocalNotification({
            title: notifTitle,
            body: notifBody,
            tag: isTagged ? `mention-${msg.id}` : `squad-msg-${msg.channel_id}`,
            url: `/#${wsPage}`,
            data: {
              channelId: msg.channel_id,
              messageId: msg.id,
              isMention: isTagged,
            }
          })
        })
        .subscribe()
    })()

    return () => {
      clearInterval(interval)
      if (realtimeChannel) supabase.removeChannel(realtimeChannel)
    }
  }, [role, page])

  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([])
      return
    }
    const q = searchQuery.trim()
    const timeout = setTimeout(async () => {
      setSearching(true)
      const results: typeof searchResults = []
      try {
        if (role === 'hr' || role === 'superadmin') {
          const { data: staffMatches } = await supabase
            .from('staff')
            .select('id, full_name, staff_code, job_title')
            .or(`full_name.ilike.%${q}%,staff_code.ilike.%${q}%`)
            .limit(5)
          ;(staffMatches || []).forEach((s: any) => {
            results.push({
              id: `staff-${s.id}`,
              icon: <IconUsers />,
              primary: s.full_name,
              secondary: `${s.staff_code}${s.job_title ? ' · ' + s.job_title : ''}`,
              category: 'Staff',
              onClick: () => {
                onSelectStaff?.(s.id)
                onNavigate('hr-profile')
                setShowSearch(false)
                setSearchQuery('')
              },
            })
          })
        }

        if (role === 'accountant' || role === 'superadmin') {
          const { data: staffForPayslips } = await supabase
            .from('staff')
            .select('id, full_name')
            .ilike('full_name', `%${q}%`)
            .limit(5)
          const staffIds = (staffForPayslips || []).map((s: any) => s.id)
          if (staffIds.length > 0) {
            const { data: payslipMatches } = await supabase
              .from('payslips')
              .select('id, net_pay, staff_id, staff(full_name), payroll_periods(period_label)')
              .in('staff_id', staffIds)
              .order('created_at', { ascending: false })
              .limit(5)
            ;(payslipMatches || []).forEach((p: any) => {
              results.push({
                id: `payslip-${p.id}`,
                icon: <IconFileText />,
                primary: `${p.staff?.full_name || 'Payslip'} — ${p.payroll_periods?.period_label || ''}`,
                secondary: `Net pay: ₦${(p.net_pay || 0).toLocaleString()}`,
                category: 'Payslips',
                onClick: () => {
                  onSelectPayslip?.(p.id)
                  onNavigate('ac-payslip')
                  setShowSearch(false)
                  setSearchQuery('')
                },
              })
            })
          }
        }

        if (role === 'staff') {
          const { data: myPayslips } = await supabase
            .from('payslips')
            .select('id, net_pay, payroll_periods(period_label)')
            .order('created_at', { ascending: false })
            .limit(20)
          ;(myPayslips || [])
            .filter((p: any) => (p.payroll_periods?.period_label || '').toLowerCase().includes(q.toLowerCase()))
            .slice(0, 5)
            .forEach((p: any) => {
              results.push({
                id: `mypayslip-${p.id}`,
                icon: <IconFileText />,
                primary: p.payroll_periods?.period_label || 'Payslip',
                secondary: `Net pay: ₦${(p.net_pay || 0).toLocaleString()}`,
                category: 'My Payslips',
                onClick: () => {
                  onSelectPayslip?.(p.id)
                  onNavigate('st-payslip')
                  setShowSearch(false)
                  setSearchQuery('')
                },
              })
            })
        }

        if (role === 'auditor' || role === 'superadmin') {
          const { data: auditMatches } = await supabase
            .from('audit_log')
            .select('id, action, entity, actor_name, details, created_at')
            .or(`actor_name.ilike.%${q}%,details.ilike.%${q}%,entity.ilike.%${q}%`)
            .order('created_at', { ascending: false })
            .limit(5)
          ;(auditMatches || []).forEach((a: any) => {
            results.push({
              id: `audit-${a.id}`,
              icon: <IconList />,
              primary: `${a.action} — ${a.entity}`,
              secondary: a.details || a.actor_name || '',
              category: 'Audit Log',
              onClick: () => {
                onNavigate(role === 'superadmin' ? 'sa-audit' : 'au-audit')
                setShowSearch(false)
                setSearchQuery('')
              },
            })
          })
        }

        setSearchResults(results)
      } catch (err) {
        console.error('Error searching:', err)
      } finally {
        setSearching(false)
      }
    }, 300)

    return () => clearTimeout(timeout)
  }, [searchQuery, role])

  const pageTitles: Partial<Record<Page, string>> = {
    'sa-dashboard': 'Dashboard', 'sa-users': 'User Management',
    'sa-settings': 'System Settings', 'sa-audit': 'Audit Log',
    'sa-salary-defaults': 'Salary Defaults', 'sa-tax-bands': 'PAYE Tax Bands',
    'hr-dashboard': 'Dashboard', 'hr-directory': 'Staff Directory',
    'hr-add-staff': 'Add New Staff', 'hr-id-cards': 'ID Card Generator',
    'hr-profile': 'Staff Profile',
    'hr-attendance-daily': 'Daily Attendance', 'hr-attendance-summary': 'Monthly Attendance Summary',
    'hr-leave-mgmt': 'Leave Management', 'hr-leave-config': 'Leave Configuration',
    'ac-dashboard': 'Dashboard', 'ac-payroll': 'Payroll Run',
    'ac-payslip': 'Payslips', 'ac-reports': 'Financial Reports',
    'ac-tax-remittance': 'Tax Remittance Report',
    'au-dashboard': 'Dashboard', 'au-audit': 'Audit Trail',
    'au-flags': 'Flags & Comments', 'au-compliance': 'Compliance Reports',
    'st-dashboard': 'My Dashboard', 'st-payslips': 'My Payslips',
    'st-profile': 'My Profile', 'st-id-card': 'My ID Card',
    'st-attendance': 'My Attendance', 'st-leave': 'My Leave',
    'st-appraisal': 'My Appraisal',
    'st-workspace': 'Team Hub & Chat',
    'st-tasks': 'Tasks & Sprints',
    'st-calendar': 'Task Calendar',
    'sa-workspace': 'Team Hub & Chat',
    'sa-tasks': 'Tasks & Sprints',
    'sa-calendar': 'Task Calendar',
    'sa-appraisals': 'Appraisal Builder',
    'hr-workspace': 'Team Hub & Chat',
    'hr-tasks': 'Tasks & Sprints',
    'hr-calendar': 'Task Calendar',
    'hr-team-monitoring': 'Team Monitoring',
    'hr-holidays': 'Public Holidays',
    'workspace': 'Workspace Hub',
    'tasks': 'Tasks & Kanban',
    'calendar': 'Task Calendar',
    'team-monitoring': 'Team Monitoring',
    'hr-appraisal-cycles': 'Appraisal Cycles', 'hr-appraisal-form': 'Appraisal Form',
    'hr-appraisal-summary': 'Appraisal Summary',
    'profile': 'My Profile',
  }

  const markAllRead = () => {
    setNotifs(n => {
      const readIds = n.map(x => x.id)
      try {
        const stored = JSON.parse(localStorage.getItem('hris_read_notif_ids') || '[]')
        const merged = Array.from(new Set([...stored, ...readIds]))
        localStorage.setItem('hris_read_notif_ids', JSON.stringify(merged))
      } catch {}
      return n.map(x => ({ ...x, read: true }))
    })
  }

  const displayName = currentUser?.name || userName || 'User'
  const displayPhoto = currentUser?.photo || userPhoto || null
  const displayEmail = currentUser?.email || userEmail || ''
  const displayInitials = getInitials(displayName)

  // Robust calculation of administrative credentials
  const effectiveAuthRole: Role = (
    authenticatedRole && authenticatedRole !== 'staff'
      ? authenticatedRole
      : (typeof localStorage !== 'undefined' && (localStorage.getItem('hris_authenticated_role') as Role)) && localStorage.getItem('hris_authenticated_role') !== 'staff'
      ? (localStorage.getItem('hris_authenticated_role') as Role)
      : (['rasqopym@gmail.com', 'firstoptions@gmail.com'].includes(displayEmail.toLowerCase()) || ['rasqopym@gmail.com', 'firstoptions@gmail.com'].includes((userEmail || '').toLowerCase()))
      ? 'superadmin'
      : 'staff'
  )
  const canSwitchToAdmin = effectiveAuthRole !== 'staff'
  const authRoleLabel = roleLabels[effectiveAuthRole] || 'Super Admin'

  return (
    <div className="flex h-screen bg-slate-50/80 overflow-hidden">
      {/* Mobile sidebar backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          flex flex-col flex-none transition-all duration-300
          fixed md:relative z-50 md:z-auto h-full
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
        style={{
          width: undefined, // Handled by responsive classes / inline style fallback
          background: 'linear-gradient(180deg, #0f2744 0%, #1e3a5f 100%)',
          minHeight: '100vh',
        }}
      >
        <div
          className={`
            flex flex-col h-full transition-all duration-300
            w-[260px] ${collapsed ? 'md:w-[60px]' : 'md:w-[240px]'}
          `}
        >
          {/* Logo / Header */}
          <div
            className={`flex items-center border-b border-white/10 py-4 ${
              collapsed ? 'md:px-2 md:justify-center px-4 gap-3' : 'px-4 gap-3'
            }`}
            style={{ minHeight: 60 }}
          >
            <button
              onClick={() => {
                // On desktop, toggle collapse when clicking logo area if collapsed
                if (collapsed) setCollapsed(false)
              }}
              className={`flex items-center gap-3 text-left focus:outline-none ${collapsed ? 'md:cursor-pointer' : ''}`}
              title={collapsed ? 'Click to expand sidebar' : undefined}
            >
              <div className="flex-none w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm overflow-hidden">
                {companySettings.logo_url ? (
                  <img src={companySettings.logo_url} alt={companySettings.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-white font-display font-bold text-xs uppercase">
                    {companySettings.name ? companySettings.name.slice(0, 2) : 'HR'}
                  </span>
                )}
              </div>
              {/* Show text if not collapsed on desktop, or ALWAYS on mobile */}
              <div className={`${collapsed ? 'md:hidden' : 'block'} min-w-0`}>
                <div className="font-display font-semibold text-white text-sm leading-tight truncate">
                  {companySettings.name || 'HRIS'}
                </div>
                <div className="text-blue-300 text-xs truncate">
                  {companySettings.subtitle || 'HRIS Platform'}
                </div>
              </div>
            </button>

            {/* Desktop collapse toggle */}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className={`hidden md:flex text-white/50 hover:text-white transition-colors p-1.5 rounded-md hover:bg-white/10 ${
                collapsed ? 'ml-0 mt-1' : 'ml-auto'
              }`}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                {collapsed ? <polyline points="9 18 15 12 9 6"/> : <polyline points="15 18 9 12 15 6"/>}
              </svg>
            </button>

            {/* Mobile close drawer button */}
            <button
              onClick={() => setMobileOpen(false)}
              className="md:hidden ml-auto text-white/50 hover:text-white p-1.5 rounded-md hover:bg-white/10"
              title="Close menu"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>

        {/* Quick Return to Admin for Mobile Drawer */}
        {role === 'staff' && canSwitchToAdmin && (
          <div className="p-3 border-b border-white/10 md:hidden bg-blue-950/50">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                if (onToggleEmployeeView) onToggleEmployeeView()
                else onRoleChange(effectiveAuthRole)
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-98 transition-all cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
              <span>Return to {authRoleLabel}</span>
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 py-3 overflow-y-auto">
          {navSections.map((section, si) => {
            const isOpen = section.collapsible ? !!openSections[section.section || ''] : true
            return (
              <div key={si} className="mb-2">
                {section.section && (
                  section.collapsible ? (
                    <button
                      onClick={() => setOpenSections(prev => ({ ...prev, [section.section!]: !prev[section.section!] }))}
                      className={`w-full flex items-center justify-between px-4 pt-3 pb-1 text-xs font-medium tracking-widest uppercase text-blue-300/60 hover:text-blue-200/80 transition-colors ${
                        collapsed ? 'hidden md:hidden' : ''
                      } md:flex`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="flex-none">{section.icon}</span>
                        <span className={`${collapsed ? 'md:hidden' : 'inline'}`}>{section.section}</span>
                      </span>
                      <span className={`transition-transform duration-150 ${isOpen ? 'rotate-90' : ''} ${collapsed ? 'md:hidden' : 'inline'}`}>
                        <IconChevronRight />
                      </span>
                    </button>
                  ) : (
                    <div className={`px-4 pt-3 pb-1 text-xs font-medium tracking-widest uppercase ${
                      section.section === 'OTHER ROLES' ? 'text-white/30 border-t border-white/10 mt-2' : 'text-blue-300/60'
                    } ${collapsed ? 'hidden md:block' : 'block'}`}>
                      <span className={`${collapsed ? 'md:hidden' : 'inline'}`}>{section.section}</span>
                    </div>
                  )
                )}
                {isOpen && section.items.map(item => {
                  const active = page === item.page
                  return (
                    <button
                      key={item.page}
                      onClick={() => {
                        if (item.page === 'hr-add-staff') {
                          onSelectStaff?.(null)
                        }
                        onNavigate(item.page)
                        setMobileOpen(false) // always close drawer on mobile after navigation
                      }}
                      title={collapsed ? item.label : undefined}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 mx-1 text-sm font-medium transition-all duration-150 rounded-lg ${
                        active
                          ? 'bg-blue-500/25 text-white'
                          : 'text-blue-100/70 hover:bg-white/8 hover:text-white'
                      }`}
                      style={active ? { borderLeft: '3px solid #60a5fa', paddingLeft: '9px' } : { borderLeft: '3px solid transparent', paddingLeft: '9px' }}
                    >
                      <span className={`flex-none ${active ? 'text-blue-300' : 'text-blue-300/50'}`}>
                        {item.icon}
                      </span>
                      <span className={`${active ? 'font-semibold' : ''} ${collapsed ? 'md:hidden' : 'inline'}`}>
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* User info at bottom */}
        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2">
            {displayPhoto ? (
              <img src={displayPhoto} alt={displayName} className="w-8 h-8 rounded-full flex-none object-cover" />
            ) : (
              <div 
                className="w-8 h-8 rounded-full flex-none flex items-center justify-center text-white text-xs font-medium"
                style={{ backgroundColor: getAvatarColor(displayName) }}
              >
                {displayInitials}
              </div>
            )}
            <div className={`flex-1 min-w-0 ${collapsed ? 'md:hidden' : 'block'}`}>
              <div className="text-white text-xs font-medium truncate">{displayName}</div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <div className={`inline-block text-[11px] px-1.5 py-0.5 rounded font-medium ${roleBadgeColors[role]}`}>
                  {roleLabels[role]}
                </div>
                {role === 'staff' && canSwitchToAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onToggleEmployeeView) onToggleEmployeeView()
                      else onRoleChange(effectiveAuthRole)
                    }}
                    className="inline-block text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 hover:bg-emerald-500/50 transition-colors cursor-pointer"
                    title={`Click to return to ${authRoleLabel}`}
                  >
                    ↩ {authRoleLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex-none flex items-center justify-between gap-2 sm:gap-4 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 shadow-xs sticky top-0 z-50 h-14 sm:h-16 relative">
          {/* Mobile Full-Width Search Overlay */}
          {showSearch && (
            <div className="sm:hidden absolute inset-0 bg-white z-50 flex items-center px-3 gap-2 border-b border-slate-200 shadow-sm animate-fadeIn">
              <span className="text-slate-400 pl-1 flex-none">
                <IconSearch />
              </span>
              <input
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search staff, payroll, logs..."
                className="flex-1 bg-transparent py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 flex-none"
                  aria-label="Clear search"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
              <button
                type="button"
                onClick={() => { setShowSearch(false); setSearchQuery('') }}
                className="text-xs font-semibold text-slate-600 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition-colors flex-none"
              >
                Cancel
              </button>
              {searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-full bg-white shadow-xl border-b border-slate-200 max-h-[70vh] overflow-y-auto z-50">
                  {searching ? (
                    <div className="px-4 py-4 text-sm text-slate-400 text-center">Searching...</div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-4 py-4 text-sm text-slate-400 text-center">No results found</div>
                  ) : (
                    Object.entries(
                      searchResults.reduce((acc: Record<string, typeof searchResults>, r) => {
                        acc[r.category] = acc[r.category] || []
                        acc[r.category].push(r)
                        return acc
                      }, {})
                    ).map(([category, items]) => (
                      <div key={category}>
                        <div className="px-4 pt-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-50/80">{category}</div>
                        {items.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              item.onClick()
                              setShowSearch(false)
                            }}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                          >
                            <span className="flex-none text-slate-400">{item.icon}</span>
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-slate-800 truncate">{item.primary}</div>
                              <div className="text-xs text-slate-500 truncate">{item.secondary}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Left section: Hamburger & Breadcrumb */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Hamburger — mobile only */}
            <button
              type="button"
              className="md:hidden flex-none p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-95 transition-all"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>

            {/* Breadcrumb/title */}
            <div className="min-w-0 flex items-center">
              <span className="font-semibold text-slate-800 text-sm sm:text-base tracking-tight truncate">
                {pageTitles[page] || 'Page'}
              </span>
            </div>
          </div>

          {/* Center: Desktop Search */}
          <div className="hidden sm:block flex-1 max-w-xs md:max-w-sm mx-2 md:mx-4 relative">
            {showSearch ? (
              <div className="relative anim-fade z-50">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <IconSearch />
                </span>
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search staff, payroll, logs..."
                  className="w-full pl-9 pr-8 py-1.5 text-sm rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                )}
                {searchQuery.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-slate-100 max-h-80 overflow-y-auto">
                    {searching ? (
                      <div className="px-4 py-4 text-sm text-slate-400 text-center">Searching...</div>
                    ) : searchResults.length === 0 ? (
                      <div className="px-4 py-4 text-sm text-slate-400 text-center">No results found</div>
                    ) : (
                      Object.entries(
                        searchResults.reduce((acc: Record<string, typeof searchResults>, r) => {
                          acc[r.category] = acc[r.category] || []
                          acc[r.category].push(r)
                          return acc
                        }, {})
                      ).map(([category, items]) => (
                        <div key={category}>
                          <div className="px-4 pt-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-50/80">{category}</div>
                          {items.map(item => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                item.onClick()
                                setShowSearch(false)
                              }}
                              className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                            >
                              <span className="flex-none text-slate-400">{item.icon}</span>
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-slate-800 truncate">{item.primary}</div>
                                <div className="text-xs text-slate-500 truncate">{item.secondary}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSearch(true)}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-slate-100/70 text-slate-400 hover:text-slate-600 text-sm transition-all"
              >
                <div className="flex items-center gap-2">
                  <IconSearch />
                  <span className="text-slate-400 text-xs md:text-sm">Quick search...</span>
                </div>
                <span className="hidden md:inline text-[11px] font-medium border border-slate-200 rounded-md px-1.5 py-0.5 text-slate-400 bg-white shadow-2xs">⌘K</span>
              </button>
            )}
          </div>

          {/* Right section: Mobile search button + Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Mobile search trigger */}
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              className="sm:hidden p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 active:scale-95 transition-all"
              aria-label="Open search"
            >
              <IconSearch />
            </button>

            {/* Dual Role / Employee View Toggle */}
            {canSwitchToAdmin && (
              <button
                type="button"
                onClick={onToggleEmployeeView}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shadow-xs cursor-pointer ${
                  role === 'staff'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:brightness-105 ring-2 ring-emerald-400/30'
                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                }`}
                title={role === 'staff' ? `Switch back to ${authRoleLabel} Portal` : 'Switch to Staff Self-Service Portal (My Payslips, Attendance, Leave...)'}
              >
                {role === 'staff' ? (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
                    <span><span className="hidden sm:inline">Back to </span>{authRoleLabel}</span>
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    <span>Employee View</span>
                  </>
                )}
              </button>
            )}

            {/* Auditor read-only badge */}
            {role === 'auditor' && (
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 border border-amber-200">
                View Only
              </span>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setShowNotifications(!showNotifications); setShowUserMenu(false) }}
                className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors focus:outline-hidden cursor-pointer"
                title={unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : 'Notifications'}
              >
                <IconBell />
                {unreadCount > 0 && (
                  <span
                    className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 bg-gradient-to-r from-red-600 to-rose-600 text-white text-[10px] font-bold leading-none rounded-full flex items-center justify-center ring-2 ring-white shadow-xs pointer-events-none tabular-nums"
                    aria-label={`${unreadCount} unread notifications`}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                false && <div className="hidden">
                  {/* Header */}
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm text-slate-800">Notifications</span>
                      {unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">
                          {unreadCount} new
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setNotifs(prev => prev.map(n => ({ ...n, read: true })))}
                        className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold cursor-pointer"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  {/* Push Notification Opt-In Banner */}
                  <div className="p-3 border-b border-slate-100 bg-gradient-to-br from-blue-50 to-indigo-50/40">
                    {'Notification' in window ? (
                      notifPermission === 'granted' ? (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-semibold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-none" />
                            <span>Push Notifications Active</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleSendTestNotification}
                            className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 bg-white hover:bg-slate-50 px-2 py-1 rounded-lg border border-blue-200 shadow-2xs transition-colors cursor-pointer"
                          >
                            Send Test Alert
                          </button>
                        </div>
                      ) : notifPermission === 'denied' ? (
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                            <span>Notifications Blocked by Browser</span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-snug">
                            To enable reminders, tap the <strong>lock / tune icon</strong> in your browser address bar and set <strong>Notifications to Allow</strong>.
                          </p>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-xs text-slate-800">Turn On Push Notifications</div>
                            <div className="text-[11px] text-slate-500 leading-snug">Get clock-in, leave & task alerts on this device</div>
                          </div>
                          <button
                            type="button"
                            onClick={handleSendTestNotification}
                            className="flex-none px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                          >
                            Turn On
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="text-xs text-slate-500">Push notifications not supported on this browser</div>
                    )}
                  </div>

                  {/* Notification List */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifs.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 text-xs">
                        <svg className="w-8 h-8 mx-auto text-slate-300 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                        No notifications yet
                      </div>
                    ) : (
                      notifs.map(n => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))
                            if (n.navigateTo) {
                              onNavigate(n.navigateTo)
                              setShowNotifications(false)
                            }
                          }}
                          className={`w-full text-left p-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer ${
                            !n.read ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full mt-1.5 flex-none ${
                            n.type === 'error' ? 'bg-red-500' : n.type === 'warning' ? 'bg-amber-400' : 'bg-blue-500'
                          }`} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className={`text-xs truncate ${!n.read ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                                {n.title}
                              </span>
                              <span className="text-[10px] text-slate-400 flex-none">{n.timestamp}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-snug">
                              {n.message}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => { setShowUserMenu(!showUserMenu); setShowNotifications(false) }}
                className="flex items-center gap-2 p-1 sm:pl-2 sm:pr-2.5 sm:py-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                {displayPhoto ? (
                  <img src={displayPhoto} alt={displayName} className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover ring-2 ring-slate-200/80" />
                ) : (
                  <div 
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold shadow-xs ring-2 ring-white"
                    style={{ backgroundColor: getAvatarColor(displayName) }}
                  >
                    {displayInitials}
                  </div>
                )}
                <div className="text-left hidden md:block">
                  <div className="text-xs font-semibold text-slate-800 leading-tight max-w-[120px] truncate">{displayName.split(' ')[0]}</div>
                  <div className="text-[11px] text-slate-500 leading-tight truncate">{roleLabels[role]}</div>
                </div>
                <svg className="hidden sm:block text-slate-400 w-3 h-3 ml-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-1.5 w-64 bg-white rounded-xl shadow-xl border border-slate-100 py-1.5 z-50 animate-fadeIn">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <div className="text-sm font-semibold text-slate-800 truncate">{displayName}</div>
                    <div className="text-xs text-slate-500 truncate">{displayEmail}</div>
                  </div>
                  
                  {/* Quick Switch Option in Menu */}
                  {canSwitchToAdmin && (
                    <div className="border-b border-slate-100 py-1 bg-slate-50/50">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setShowUserMenu(false)
                          if (onToggleEmployeeView) onToggleEmployeeView()
                          else onRoleChange(effectiveAuthRole)
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 active:bg-blue-100 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                          {role === 'staff' ? `Return to ${authRoleLabel}` : 'Switch to Employee View'}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-medium">
                          {role === 'staff' ? 'Admin Portal' : 'Self-Service'}
                        </span>
                      </button>
                    </div>
                  )}

                  <div className="py-1">
                    {role === 'staff' && (
                      <button
                        type="button"
                        onClick={() => { onNavigate('st-profile'); setShowUserMenu(false) }}
                        className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-between"
                      >
                        <span>Employment & Records</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">HR</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => { onNavigate('profile'); setShowUserMenu(false) }}
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-between"
                    >
                      <span>{role === 'staff' ? 'Account & Security' : 'My Profile'}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">Security</span>
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto relative bg-slate-50/60 pb-16 md:pb-0">
          {/* Employee View Active Banner */}
          {role === 'staff' && canSwitchToAdmin && (
            <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-950 text-white px-3 sm:px-4 py-2 text-xs flex items-center justify-between shadow-xs sticky top-0 z-30 border-b border-blue-500/20">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-none" />
                <span className="truncate">
                  <span className="hidden sm:inline">Viewing </span>
                  <strong>Employee Portal</strong>
                  <span className="hidden md:inline"> ({displayName}) · Personal attendance, leave & payslips</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onToggleEmployeeView) onToggleEmployeeView()
                  else onRoleChange(effectiveAuthRole)
                }}
                className="flex-none ml-2 px-2.5 py-1 bg-white/15 hover:bg-white/25 active:scale-95 rounded-lg text-white text-xs font-semibold transition-all flex items-center gap-1.5 border border-white/10 cursor-pointer"
              >
                <span>Return to {authRoleLabel}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          )}
          {children}

          {/* Click outside to close menus */}
          {(showUserMenu || showNotifications || showSearch) && (
            <div
              className="fixed inset-0 z-40 bg-transparent"
              onClick={() => { setShowUserMenu(false); setShowNotifications(false); setShowSearch(false); setSearchQuery('') }}
            />
          )}
        </main>

        {/* ── Mobile Bottom Navigation Bar (PWA Touch Bar) ── */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 px-1 py-1.5 flex items-center justify-around shadow-lg">
          {role === 'staff' ? (
            <>
              <button
                onClick={() => onNavigate('st-dashboard')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'st-dashboard' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconGrid />
                <span className="text-[10px]">Home</span>
              </button>
              <button
                onClick={() => onNavigate('st-attendance')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'st-attendance' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconCalendar />
                <span className="text-[10px]">Clock In</span>
              </button>
              <button
                onClick={() => onNavigate('st-workspace')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'st-workspace' || page === 'st-tasks' || page === 'st-calendar' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconBriefcase />
                <span className="text-[10px]">Workspace</span>
              </button>
              <button
                onClick={() => onNavigate('st-payslips')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'st-payslips' || page === 'st-payslip' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconFileText />
                <span className="text-[10px]">Payslips</span>
              </button>
              <button
                onClick={() => setMobileOpen(true)}
                className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-slate-500 hover:text-slate-800"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
                <span className="text-[10px]">Menu</span>
              </button>
            </>
          ) : role === 'hr' ? (
            <>
              <button
                onClick={() => onNavigate('hr-dashboard')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'hr-dashboard' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconGrid />
                <span className="text-[10px]">Overview</span>
              </button>
              <button
                onClick={() => onNavigate('hr-directory')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'hr-directory' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconUsers />
                <span className="text-[10px]">Staff</span>
              </button>
              <button
                onClick={() => onNavigate('hr-workspace')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'hr-workspace' || page === 'hr-tasks' || page === 'hr-calendar' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconBriefcase />
                <span className="text-[10px]">Workspace</span>
              </button>
              <button
                onClick={() => onNavigate('hr-attendance-daily')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'hr-attendance-daily' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconCalendar />
                <span className="text-[10px]">Attendance</span>
              </button>
              <button
                onClick={() => setMobileOpen(true)}
                className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-slate-500 hover:text-slate-800"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
                <span className="text-[10px]">More</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onNavigate(role === 'superadmin' ? 'sa-dashboard' : role === 'accountant' ? 'ac-dashboard' : 'au-dashboard')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'sa-dashboard' || page === 'ac-dashboard' || page === 'au-dashboard' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconGrid />
                <span className="text-[10px]">Dashboard</span>
              </button>
              <button
                onClick={() => onNavigate(role === 'superadmin' ? 'sa-workspace' : 'workspace')}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl transition-all ${
                  page === 'sa-workspace' || page === 'sa-tasks' || page === 'sa-calendar' || page === 'workspace' ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <IconBriefcase />
                <span className="text-[10px]">Workspace</span>
              </button>
              <button
                onClick={() => setShowSearch(true)}
                className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-slate-500"
              >
                <IconSearch />
                <span className="text-[10px]">Search</span>
              </button>
              <button
                onClick={() => setMobileOpen(true)}
                className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-slate-500"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
                <span className="text-[10px]">All Pages</span>
              </button>
            </>
          )}
        </nav>
      </div>

      {/* ── PWA Install App Toast Banner ── */}
      {showInstallBanner && !isStandalone && (
        <aside
          aria-label="Install Application"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-96 z-50 bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-4 shadow-2xl border border-white/10 flex items-center gap-3.5 anim-fade-up"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-sky-500 flex-none flex items-center justify-center text-white font-bold text-xs shadow-md tracking-wider">
            HRIS
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-xs text-white leading-tight">Install HRIS App</h4>
            <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
              Install to your home screen for fast offline access and instant shift clock-in.
            </p>
          </div>
          <div className="flex flex-col gap-1.5 flex-none">
            <button
              onClick={handleInstallApp}
              className="px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              Install
            </button>
            <button
              onClick={() => {
                setShowInstallBanner(false)
                sessionStorage.setItem('pwa_install_dismissed', 'true')
              }}
              className="text-[10px] text-slate-400 hover:text-white transition-colors text-center"
            >
              Dismiss
            </button>
          </div>
        </aside>
      )}

      {/* Notifications panel */}
      {showNotifications && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20" onClick={() => setShowNotifications(false)} />
          <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-white shadow-2xl z-50 flex flex-col anim-slide-right">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <h2 className="font-display font-semibold text-slate-800">Notifications & Alerts</h2>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 rounded-full tabular-nums">
                    {unreadCount} unread
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSendTestNotification}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium hover:underline flex items-center gap-1 cursor-pointer"
                  title="Trigger a test push notification to verify alerts on this device"
                >
                  🔔 Test
                </button>
                <button onClick={markAllRead} className="text-xs text-slate-500 hover:text-blue-600 hover:underline">
                  Mark all read
                </button>
                <button onClick={() => setShowNotifications(false)} className="p-1 rounded hover:bg-slate-100 text-slate-400">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* Push Notification Opt-in Prompt */}
            {'Notification' in window && notifPermission !== 'granted' && (
              <div className="p-3.5 mx-4 mt-3 bg-blue-50/90 border border-blue-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center flex-none">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-blue-950">Enable Push Notifications</div>
                    <div className="text-[11px] text-blue-700">{notifPermission === 'denied' ? 'Blocked in browser — tap the lock/tune icon in your address bar and set Notifications to Allow.' : 'Get shift reminders & task alerts'}</div>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    const res = await requestNotificationPermission(); setNotifPermission(res)
                    if (res === 'granted') {
                      sendLocalNotification({
                        title: 'Notifications Enabled',
                        body: 'You will now receive timely reminders for clock-in, approvals, and important company tasks.',
                      })
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex-none shadow-xs transition-colors"
                >
                  Enable
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              {notifs.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center h-72 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                      <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-700">No Notifications</h3>
                    <p className="text-xs text-slate-400 max-w-[220px]">
                      You are all caught up! Shift reminders, approvals, and alerts will appear here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendTestNotification}
                    className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                  >
                    🔔 Send Test Alert
                  </button>
                </div>
              ) : (
                notifs.map(n => (
                  <div
                    key={n.id}
                    onClick={() => {
                      setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))
                      try {
                        const stored = JSON.parse(localStorage.getItem('hris_read_notif_ids') || '[]')
                        if (!stored.includes(n.id)) {
                          localStorage.setItem('hris_read_notif_ids', JSON.stringify([...stored, n.id]))
                        }
                      } catch {}
                      if (n.navigateTo) {
                        setShowNotifications(false)
                        onNavigate(n.navigateTo as any)
                      }
                    }}
                    className={`px-5 py-4 border-b border-slate-50 cursor-pointer hover:bg-slate-50 transition-colors ${!n.read ? 'bg-blue-50/50' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 w-2 h-2 rounded-full flex-none ${
                        n.type === 'success' ? 'bg-emerald-500' :
                        n.type === 'warning' ? 'bg-amber-500' :
                        n.type === 'error' ? 'bg-red-500' : 'bg-blue-500'
                      } ${n.read ? 'opacity-30' : ''}`} />
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${n.read ? 'text-slate-500' : 'text-slate-800'}`}>{n.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-slate-400">{n.timestamp}</span>
                          {n.source === 'workspace' && !n.read && (
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded-full">
                              Workspace →
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
