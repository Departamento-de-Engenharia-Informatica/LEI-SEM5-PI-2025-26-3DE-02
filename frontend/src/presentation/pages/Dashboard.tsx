import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { 
  UsersIcon, 
  CubeIcon, 
  ArchiveBoxIcon, 
  TruckIcon, 
  CalendarIcon, 
  ClockIcon,
  BriefcaseIcon
} from '@heroicons/react/24/outline'

import { staffMemberContainer } from '@/infrastructure/staff-member/di/staffMemberContainer'
import { resourceContainer } from '@/infrastructure/resource/di/resourceContainer'
import { storageAreaContainer } from '@/infrastructure/storage-area/di/storageAreaContainer'
import { vesselRecordContainer } from '@/infrastructure/vessel-record/di/vesselRecordContainer'
import { vesselVisitContainer } from '@/infrastructure/vessel-visit/di/vesselVisitContainer'

const Dashboard = () => {
  const { t } = useTranslation()
  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Fetch Staff Members
  const { data: staffMembers = [] } = useQuery({
    queryKey: ['staffMembers'],
    queryFn: () => staffMemberContainer.getAllStaffMembersUseCase().execute()
  })

  // Fetch Resources
  const { data: resources = [] } = useQuery({
    queryKey: ['resources'],
    queryFn: () => resourceContainer.getAllResourcesUseCase().execute()
  })

  // Fetch Storage Areas
  const { data: storageAreas = [] } = useQuery({
    queryKey: ['storageAreas'],
    queryFn: () => storageAreaContainer.getAllStorageAreasUseCase().execute()
  })

  // Fetch Vessels (Records)
  const { data: vessels = [] } = useQuery({
    queryKey: ['vessels'],
    queryFn: () => vesselRecordContainer.getAllVesselRecordsUseCase().execute()
  })

  // Fetch Vessel Visits
  const { data: vesselVisits = [] } = useQuery({
    queryKey: ['vesselVisits'],
    queryFn: () => vesselVisitContainer.getAllVesselVisitsUseCase().execute()
  })

  // Calculate Statistics
  const today = new Date()
  const todayStr = format(today, 'yyyy-MM-dd')
  const dayOfWeek = today.getDay() // 0 (Sunday) to 6 (Saturday)

  const visitsToday = vesselVisits.filter(visit => {
    if (!visit.estimatedArrival) return false
    const visitDate = new Date(visit.estimatedArrival)
    return format(visitDate, 'yyyy-MM-dd') === todayStr
  }).length

  const staffWorkingToday = staffMembers.filter(staff => 
    staff.daysOfWeek && staff.daysOfWeek.includes(dayOfWeek)
  ).length

  const stats = [
    {
      title: 'Staff Members',
      value: staffMembers.length,
      icon: UsersIcon,
      color: 'bg-blue-500'
    },
    {
      title: 'Staff Working Today',
      value: staffWorkingToday,
      icon: BriefcaseIcon,
      color: 'bg-green-500'
    },
    {
      title: 'Resources',
      value: resources.length,
      icon: CubeIcon,
      color: 'bg-purple-500'
    },
    {
      title: 'Storage Areas',
      value: storageAreas.length,
      icon: ArchiveBoxIcon,
      color: 'bg-orange-500'
    },
    {
      title: 'Vessels',
      value: vessels.length,
      icon: TruckIcon, // Using Truck as generic transport, or could use a custom ship icon if available
      color: 'bg-indigo-500'
    },
    {
      title: 'Total Vessel Visits',
      value: vesselVisits.length,
      icon: CalendarIcon,
      color: 'bg-teal-500'
    },
    {
      title: 'Vessel Visits Today',
      value: visitsToday,
      icon: ClockIcon,
      color: 'bg-red-500'
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      {/* Header with Date and Time */}
      <div className="mb-8 flex justify-between items-center bg-white p-6 rounded-xl shadow-sm">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('app.dashboard')}</h1>
          <p className="text-gray-500 mt-1">Overview of port operations</p>
        </div>
        <div className="text-right">
          <div className="text-3xl font-mono font-bold text-gray-800">
            {format(currentTime, 'HH:mm:ss')}
          </div>
          <div className="text-gray-500 font-medium">
            {format(currentTime, 'EEEE, MMMM do, yyyy')}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm p-8 transition-all hover:shadow-md h-44">
            <div className="flex items-center justify-between h-full">
              <div>
                <p className="text-base font-medium text-gray-500 mb-2">{stat.title}</p>
                <p className="text-4xl font-extrabold text-gray-900">{stat.value}</p>
              </div>
              <div className={`p-4 rounded-lg ${stat.color} bg-opacity-10 flex items-center justify-center`}>
                <stat.icon className={`w-12 h-12 ${stat.color.replace('bg-', 'text-')}`} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Dashboard
