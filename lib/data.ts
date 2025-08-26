// --- User and Authentication Types ---
export type UserRole = "admin" | "it_technician" | "employee"
export type UserStatus = "active" | "inactive" | "suspended"

export interface User {
  id: string
  name: string
  email: string
  password?: string // Only for mock data, never store plain passwords in real app
  role: UserRole
  department: string
  status: UserStatus
  createdAt: string
  lastLogin: string
  avatar?: string
  employeeId?: string // Added employeeId to User type
}

// --- Auth Context Type (for lib/auth.tsx) ---
export interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>
  signup: (
    userData: Omit<User, "id" | "createdAt" | "lastLogin" | "status" | "avatar"> & {
      password: string
      confirmPassword: string
    },
  ) => Promise<{ success: boolean; message?: string }>
  logout: () => void
  isAuthenticated: boolean
  isLoading: boolean
  isITStaff: boolean
  isITAdmin: boolean // Added for specific admin checks
  isITTechnician: boolean // Added for specific technician checks
  isEmployee: boolean
}

// --- Asset Management Types ---
export type AssetCondition = "New" | "Good" | "Fair" | "Poor" | "Damaged"
export type AssetStatus = "In Use" | "Available" | "Under Maintenance" | "Retired"

export interface Asset {
  id: string
  type: string // e.g., Laptop, Monitor, Vehicle, Server
  serialNumber: string
  condition: AssetCondition
  location: string // e.g., Office A, Warehouse, Remote
  description?: string
  assignedTo?: string // Name of the user it's assigned to
  assignedToId?: string // ID of the user it's assigned to
  assignedDate?: string // ISO date string
  status?: AssetStatus // Derived or explicitly set
  purchaseDate?: string // ISO date string
  cost?: number
  warrantyEndDate?: string // ISO date string
  createdBy: string // User ID or Name
  createdAt: string // ISO date string
  lastUpdated?: string // ISO date string
}

export type AssetRequestStatus = "Pending" | "Approved" | "Rejected" | "Fulfilled" | "Cancelled" // Added Cancelled

export interface AssetRequest {
  id: string
  assetType: string
  reason: string
  urgency: "Low" | "Medium" | "High" // Added urgency
  requestedBy: string // User ID or Name
  requestedById: string // User ID
  requestDate: string // ISO date string
  status: AssetRequestStatus
  assignedAssetId?: string
  assignedToTechnician?: string // Technician ID or Name
  resolutionNotes?: string
  resolvedAt?: string // ISO date string
}

// --- Ticket Management Types ---
export type TicketStatus = "Open" | "In Progress" | "Resolved" | "Closed" | "Reopened" | "Pending User" // Added Pending User
export type TicketPriority = "Low" | "Medium" | "High" | "Critical" // Changed Urgent to Critical
export type TicketCategory = "Hardware" | "Software" | "Network" | "Access" | "Other" // Changed Account to Access

export interface Ticket {
  id: string
  title: string // Changed subject to title
  description: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  reportedBy: string // User ID or Name
  reportedById: string // User ID
  department: string // Department of the reported user
  createdAt: string // ISO date string
  updatedAt: string // ISO date string
  assignedTo?: string // Technician ID or Name
  assignedToId?: string // Technician ID
  resolutionNotes?: string
  resolvedAt?: string // ISO date string
  closedAt?: string // ISO date string
  comments?: Comment[] // Added comments
}

// --- Comment Type (for Tickets) ---
export interface Comment {
  id: string
  userId: string
  userName: string
  text: string
  createdAt: string
  isInternal?: boolean // True if only visible to IT staff
}

// --- Notification Types ---
export type NotificationType = "info" | "success" | "warning" | "error"

export interface Notification {
  id: string
  userId: string
  message: string
  type: NotificationType
  read: boolean
  createdAt: string // ISO date string
  category: "ticket" | "asset" | "request" | "system" | "user" // Added user category
  actionUrl?: string // URL to navigate to when clicked
}

// --- System Activity Log Types ---
export type SystemActivityCategory = "user" | "asset" | "ticket" | "request" | "system" | "auth"

export interface SystemActivity {
  id: string
  userId: string // User who performed the action
  userName: string
  action: string // e.g., "created user", "updated asset", "logged in"
  details: string // More specific details
  timestamp: string // ISO date string
  category: SystemActivityCategory // e.g., "user", "asset", "ticket"
}

// --- Mock Data ---

export const mockUsers: User[] = [
  {
    id: "USR001",
    name: "Alice Smith",
    email: "alice.smith@example.com",
    password: "password123", // For mock login
    role: "admin",
    department: "IT",
    status: "active",
    createdAt: "2023-01-15T10:00:00Z",
    lastLogin: "2024-07-28T14:30:00Z",
    avatar: "/placeholder.svg?height=32&width=32",
    employeeId: "IT001",
  },
  {
    id: "USR002",
    name: "Bob Johnson",
    email: "bob.johnson@example.com",
    password: "password123", // For mock login
    role: "it_technician",
    department: "IT",
    status: "active",
    createdAt: "2023-02-20T11:00:00Z",
    lastLogin: "2024-07-28T14:25:00Z",
    avatar: "/placeholder.svg?height=32&width=32",
    employeeId: "IT002",
  },
  {
    id: "USR003",
    name: "Charlie Brown",
    email: "charlie.brown@example.com",
    password: "password123", // For mock login
    role: "employee",
    department: "Sales",
    status: "active",
    createdAt: "2023-03-10T09:00:00Z",
    lastLogin: "2024-07-28T10:00:00Z",
    avatar: "/placeholder.svg?height=32&width=32",
    employeeId: "EMP001",
  },
  {
    id: "USR004",
    name: "Diana Prince",
    email: "diana.prince@example.com",
    password: "password123", // For mock login
    role: "employee",
    department: "Marketing",
    status: "active",
    createdAt: "2023-04-01T13:00:00Z",
    lastLogin: "2024-07-27T16:00:00Z",
    avatar: "/placeholder.svg?height=32&width=32",
    employeeId: "EMP002",
  },
  {
    id: "USR005",
    name: "Eve Adams",
    email: "eve.adams@example.com",
    password: "password123", // For mock login
    role: "employee",
    department: "HR",
    status: "inactive",
    createdAt: "2023-05-05T08:00:00Z",
    lastLogin: "2024-06-15T09:00:00Z",
    avatar: "/placeholder.svg?height=32&width=32",
    employeeId: "EMP003",
  },
]

export const mockAssets: Asset[] = [
  {
    id: "ASSET001",
    type: "Laptop",
    serialNumber: "SN-LAP-001",
    condition: "Good",
    location: "Office A, Desk 101",
    description: "Dell XPS 15, i7, 16GB RAM",
    assignedTo: "Charlie Brown",
    assignedToId: "USR003",
    assignedDate: "2023-03-15T09:30:00Z",
    status: "In Use",
    purchaseDate: "2023-03-10T00:00:00Z",
    cost: 1500.0,
    warrantyEndDate: "2026-03-10T00:00:00Z",
    createdBy: "Alice Smith",
    createdAt: "2023-03-10T09:00:00Z",
    lastUpdated: "2024-07-20T10:00:00Z",
  },
  {
    id: "ASSET002",
    type: "Monitor",
    serialNumber: "SN-MON-002",
    condition: "New",
    location: "Warehouse, Shelf B",
    description: "LG 27-inch 4K Monitor",
    status: "Available",
    purchaseDate: "2024-01-20T00:00:00Z",
    cost: 350.0,
    warrantyEndDate: "2027-01-20T00:00:00Z",
    createdBy: "Bob Johnson",
    createdAt: "2024-01-20T10:00:00Z",
    lastUpdated: "2024-01-20T10:00:00Z",
  },
  {
    id: "ASSET003",
    type: "Server",
    serialNumber: "SN-SRV-003",
    condition: "Fair",
    location: "Server Room, Rack 3",
    description: "HP ProLiant DL380 Gen10",
    status: "In Use",
    purchaseDate: "2022-06-01T00:00:00Z",
    cost: 5000.0,
    warrantyEndDate: "2025-06-01T00:00:00Z",
    createdBy: "Alice Smith",
    createdAt: "2022-06-01T14:00:00Z",
    lastUpdated: "2024-07-25T11:00:00Z",
  },
  {
    id: "ASSET004",
    type: "Vehicle",
    serialNumber: "VIN-VEH-004",
    condition: "Good",
    location: "Field Office A, Parking",
    description: "Ford Transit Connect Van",
    assignedTo: "Diana Prince",
    assignedToId: "USR004",
    assignedDate: "2023-04-05T10:00:00Z",
    status: "In Use",
    purchaseDate: "2023-04-01T00:00:00Z",
    cost: 28000.0,
    warrantyEndDate: "2028-04-01T00:00:00Z",
    createdBy: "Alice Smith",
    createdAt: "2023-04-01T10:00:00Z",
    lastUpdated: "2024-07-10T09:00:00Z",
  },
  {
    id: "ASSET005",
    type: "Projector",
    serialNumber: "SN-PRJ-005",
    condition: "Poor",
    location: "Meeting Room 3",
    description: "Epson PowerLite 1781W",
    status: "Under Maintenance",
    purchaseDate: "2021-11-10T00:00:00Z",
    cost: 700.0,
    warrantyEndDate: "2024-11-10T00:00:00Z",
    createdBy: "Bob Johnson",
    createdAt: "2021-11-10T11:00:00Z",
    lastUpdated: "2024-07-28T15:00:00Z",
  },
]

export const mockTickets: Ticket[] = [
  {
    id: "TKT001",
    title: "Laptop not booting",
    description: "My Dell XPS 15 laptop is not turning on. I tried charging it, but no luck.",
    category: "Hardware",
    priority: "High",
    status: "Open",
    reportedBy: "Charlie Brown",
    reportedById: "USR003",
    department: "Sales",
    createdAt: "2024-07-28T09:00:00Z",
    updatedAt: "2024-07-28T09:00:00Z",
    comments: [
      {
        id: "C001",
        userId: "USR003",
        userName: "Charlie Brown",
        text: "I've tried a different charger, still nothing.",
        createdAt: "2024-07-28T09:15:00Z",
      },
    ],
  },
  {
    id: "TKT002",
    title: "Software installation request",
    description: "I need Adobe Photoshop installed on my workstation for a new marketing project.",
    category: "Software",
    priority: "Medium",
    status: "In Progress",
    reportedBy: "Diana Prince",
    reportedById: "USR004",
    department: "Marketing",
    createdAt: "2024-07-27T14:00:00Z",
    updatedAt: "2024-07-28T10:00:00Z",
    assignedTo: "Bob Johnson",
    assignedToId: "USR002",
    comments: [
      {
        id: "C002",
        userId: "USR002",
        userName: "Bob Johnson",
        text: "Acknowledged. Will schedule remote session for installation.",
        createdAt: "2024-07-28T10:00:00Z",
        isInternal: false,
      },
    ],
  },
  {
    id: "TKT003",
    title: "Network printer not responding",
    description: "The printer in the main office (HP LaserJet 400) is offline and not printing.",
    category: "Network",
    priority: "Critical",
    status: "Resolved",
    reportedBy: "Alice Smith",
    reportedById: "USR001",
    department: "IT",
    createdAt: "2024-07-26T11:00:00Z",
    updatedAt: "2024-07-26T15:00:00Z",
    assignedTo: "Bob Johnson",
    assignedToId: "USR002",
    resolutionNotes: "Rebooted printer and network switch. Printer is now online.",
    resolvedAt: "2024-07-26T15:00:00Z",
    comments: [
      {
        id: "C003",
        userId: "USR002",
        userName: "Bob Johnson",
        text: "Investigating network connectivity to printer.",
        createdAt: "2024-07-26T12:00:00Z",
        isInternal: false,
      },
      {
        id: "C004",
        userId: "USR002",
        userName: "Bob Johnson",
        text: "Issue resolved. Printer is back online.",
        createdAt: "2024-07-26T15:00:00Z",
        isInternal: false,
      },
    ],
  },
  {
    id: "TKT004",
    title: "Password reset for HR system",
    description: "I forgot my password for the internal HR portal. Please reset it.",
    category: "Access",
    priority: "Low",
    status: "Closed",
    reportedBy: "Eve Adams",
    reportedById: "USR005",
    department: "HR",
    createdAt: "2024-07-25T10:00:00Z",
    updatedAt: "2024-07-25T10:30:00Z",
    assignedTo: "Alice Smith",
    assignedToId: "USR001",
    resolutionNotes: "Password reset link sent to user's email.",
    resolvedAt: "2024-07-25T10:30:00Z",
    closedAt: "2024-07-25T11:00:00Z",
    comments: [
      {
        id: "C005",
        userId: "USR001",
        userName: "Alice Smith",
        text: "Reset link sent. Awaiting user confirmation.",
        createdAt: "2024-07-25T10:15:00Z",
        isInternal: false,
      },
    ],
  },
]

export const mockAssetRequests: AssetRequest[] = [
  {
    id: "REQ001",
    assetType: "New Laptop",
    reason: "My current laptop is old and slow, impacting my productivity.",
    urgency: "High",
    requestedBy: "Charlie Brown",
    requestedById: "USR003",
    requestDate: "2024-07-20T10:00:00Z",
    status: "Pending",
  },
  {
    id: "REQ002",
    assetType: "Ergonomic Keyboard",
    reason: "Experiencing wrist pain, need an ergonomic setup.",
    urgency: "Medium",
    requestedBy: "Diana Prince",
    requestedById: "USR004",
    requestDate: "2024-07-18T14:00:00Z",
    status: "Approved",
    assignedAssetId: "ASSET006", // Assuming a new asset would be created
    assignedToTechnician: "Bob Johnson",
    resolutionNotes: "Ergonomic keyboard ordered and will be delivered next week.",
    resolvedAt: "2024-07-22T09:00:00Z",
  },
  {
    id: "REQ003",
    assetType: "External Hard Drive",
    reason: "Need additional storage for large project files.",
    urgency: "Low",
    requestedBy: "Eve Adams",
    requestedById: "USR005",
    requestDate: "2024-07-15T11:00:00Z",
    status: "Rejected",
    resolutionNotes: "Cloud storage solutions are available and recommended for project files.",
    resolvedAt: "2024-07-16T16:00:00Z",
  },
]

export const mockNotifications: Notification[] = [
  {
    id: "NOTIF001",
    userId: "USR003",
    message: "Your ticket TKT001 'Laptop not booting' has been received.",
    type: "info",
    read: false,
    createdAt: "2024-07-28T09:01:00Z",
    category: "ticket",
    actionUrl: "/employee/tickets/TKT001",
  },
  {
    id: "NOTIF002",
    userId: "USR004",
    message: "Ticket TKT002 'Software installation request' is now In Progress.",
    type: "info",
    read: true,
    createdAt: "2024-07-28T10:05:00Z",
    category: "ticket",
    actionUrl: "/employee/tickets/TKT002",
  },
  {
    id: "NOTIF003",
    userId: "USR002",
    message: "New asset request REQ001 from Charlie Brown requires your review.",
    type: "warning",
    read: false,
    createdAt: "2024-07-20T10:05:00Z",
    category: "request",
    actionUrl: "/it/requests",
  },
  {
    id: "NOTIF004",
    userId: "USR003",
    message: "A new asset 'Laptop' (SN: SN-LAP-001) has been assigned to you.",
    type: "success",
    read: false,
    createdAt: "2023-03-15T09:35:00Z",
    category: "asset",
    actionUrl: "/employee/assets",
  },
  {
    id: "NOTIF005",
    userId: "USR001",
    message: "System update completed successfully.",
    type: "success",
    read: true,
    createdAt: "2024-07-28T03:00:00Z",
    category: "system",
  },
]

export const mockSystemActivity: SystemActivity[] = [
  {
    id: "ACT001",
    userId: "USR001",
    userName: "Alice Smith",
    action: "User Login",
    details: "Alice Smith logged in from IP 192.168.1.100",
    timestamp: "2024-07-28T14:30:00Z",
    category: "auth",
  },
  {
    id: "ACT002",
    userId: "USR002",
    userName: "Bob Johnson",
    action: "Asset Update",
    details: "Updated status of ASSET005 (Projector) to 'Under Maintenance'",
    timestamp: "2024-07-28T15:00:00Z",
    category: "asset",
  },
  {
    id: "ACT003",
    userId: "USR003",
    userName: "Charlie Brown",
    action: "Ticket Creation",
    details: "Created new ticket TKT001: 'Laptop not booting'",
    timestamp: "2024-07-28T09:00:00Z",
    category: "ticket",
  },
  {
    id: "ACT004",
    userId: "USR001",
    userName: "Alice Smith",
    action: "User Creation",
    details: "Created new user Eve Adams (USR005)",
    timestamp: "2023-05-05T08:00:00Z",
    category: "user",
  },
  {
    id: "ACT005",
    userId: "USR002",
    userName: "Bob Johnson",
    action: "Asset Request Approval",
    details: "Approved asset request REQ002 for Diana Prince",
    timestamp: "2024-07-22T09:00:00Z",
    category: "request",
  },
]

// Helper functions to simulate API calls and data retrieval
export const simulateApiCall = (data: any, delay = 500): Promise<any> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(data)
    }, delay)
  })
}

export const getUserById = (id: string): User | undefined => {
  return mockUsers.find((user) => user.id === id)
}

export const getAssetById = (id: string): Asset | undefined => {
  return mockAssets.find((asset) => asset.id === id)
}

export const getTicketById = (id: string): Ticket | undefined => {
  return mockTickets.find((ticket) => ticket.id === id)
}

export const getAssetRequestById = (id: string): AssetRequest | undefined => {
  return mockAssetRequests.find((request) => request.id === id)
}

export const getNotificationsByUserId = (userId: string): Notification[] => {
  return mockNotifications.filter((notification) => notification.userId === userId)
}

export const getSystemActivity = (): SystemActivity[] => {
  return mockSystemActivity.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

export const getAssetsAssignedToUser = (userId: string): Asset[] => {
  return mockAssets.filter((asset) => asset.assignedToId === userId)
}

export const getTicketsReportedByUser = (userId: string): Ticket[] => {
  return mockTickets.filter((ticket) => ticket.reportedById === userId)
}

export const getAssetRequestsByUserId = (userId: string): AssetRequest[] => {
  return mockAssetRequests.filter((request) => request.requestedById === userId)
}
