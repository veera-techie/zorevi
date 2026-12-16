import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import {
  mockCustomerNotifications,
  mockDesignerNotifications,
  mockAdminNotifications,
  mockWishlist,
  mockBookings,
} from '../services/mockData';
import {
  DEFAULT_LOCATION,
  getCurrentDevicePosition,
  reverseGeocodeCoordinates,
} from '../services/locationService';
import apiClient from '../services/apiClient';
import { useAuth } from './AuthContext';
import { formatDate, parseValidDate } from '../utils';

const AppContext = createContext(null);

const STORAGE_KEYS = {
  BOOKINGS: 'zorevi_shared_bookings_v2',
  WISHLIST: 'zorevi_shared_wishlist',
  CUSTOMER_NOTIFS: 'zorevi_customer_notifs',
  DESIGNER_NOTIFS: 'zorevi_designer_notifs',
  SCHEDULE: 'zorevi_designer_schedule',
  LOCATION: 'zorevi_user_location',
};

const DATABASE_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function resolveBookingDesigner(designer, fallbackId, fallbackCode) {
  const designerId = designer?.id || fallbackId;
  const designerCode = designer?.personalStylistCode || designer?.designerCode || fallbackCode;
  if (DATABASE_ID_PATTERN.test(designerId || '')) return { designerId, designerCode };
  if (designerCode) return { designerCode };

  const name = designer?.name?.trim().toLocaleLowerCase('en');
  if (!name) throw new Error('Select a personal stylist profile linked to an active account.');

  const { data } = await apiClient.get('/catalog/personal-stylists');
  if (!Array.isArray(data)) throw new Error('Could not resolve the selected personal stylist profile.');
  const matches = data.filter((profile) => profile.name?.trim().toLocaleLowerCase('en') === name);
  if (matches.length !== 1) {
    throw new Error(matches.length
      ? 'More than one active personal stylist has this name. Open a verified personal stylist profile and try again.'
      : 'This sample personal stylist profile is not linked to an active personal stylist account yet.');
  }
  return {
    designerId: matches[0].id,
    designerCode: matches[0].personalStylistCode || matches[0].designerCode,
  };
}

function normalizeServerBooking(booking) {
  if (!booking || typeof booking !== 'object') return booking;
  return {
    ...booking,
    designerId: booking.personalStylistId || booking.designerId,
    designerCode: booking.personalStylistCode || booking.designerCode,
    designerName: booking.personalStylistName || booking.designerName,
    designerFee: booking.personalStylistFee ?? booking.designerFee,
    designerNote: booking.personalStylistNote ?? booking.designerNote,
  };
}

function resolveNotificationTimestamp(notif) {
  const direct = parseValidDate(notif?.timestamp) || parseValidDate(notif?.createdAt) || parseValidDate(notif?.date);
  if (direct) return direct.toISOString();
  const epochMatch = typeof notif?.id === 'string' ? /(\d{13})$/.exec(notif.id) : null;
  if (epochMatch) {
    const fromId = parseValidDate(Number(epochMatch[1]));
    if (fromId) return fromId.toISOString();
  }
  return new Date().toISOString();
}

function normalizeNotification(notif, roleHint = 'customer') {
  if (!notif || typeof notif !== 'object') return notif;
  const timestamp = resolveNotificationTimestamp(notif);
  const type = notif.type || (notif.paymentStatus || /advance|payment|paid|invoice/i.test(notif.title || '') ? 'payment' : 'booking');
  const link = notif.link || (
    notif.bookingId
      ? (roleHint === 'designer' ? '/personal-stylist/booking-requests' : `/customer/bookings/${notif.bookingId}`)
      : undefined
  );
  return {
    ...notif,
    type,
    timestamp,
    link,
  };
}

const initialBookings = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Error loading stored bookings', e);
  }
  return mockBookings;
};

const initialNotifications = (key, fallback, roleHint) => {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.map((n) => normalizeNotification(n, roleHint));
      }
    }
  } catch (e) {
    console.error(`Error loading notifications for ${key}`, e);
  }
  return fallback.map((n) => normalizeNotification(n, roleHint));
};

export function AppProvider({ children }) {
  const { user, isAuthenticated, sessionVerified } = useAuth();
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);
  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.WISHLIST);
      return saved ? JSON.parse(saved) : mockWishlist;
    } catch {
      return mockWishlist;
    }
  });

  const [bookings, setBookings] = useState(initialBookings);
  const [bookingConfirmation, setBookingConfirmation] = useState(null);
  const [customerNotifications, setCustomerNotifications] = useState(() =>
    initialNotifications(STORAGE_KEYS.CUSTOMER_NOTIFS, mockCustomerNotifications, 'customer')
  );
  const [designerNotifications, setDesignerNotifications] = useState(() =>
    initialNotifications(STORAGE_KEYS.DESIGNER_NOTIFS, mockDesignerNotifications, 'designer')
  );
  const [adminNotifications, setAdminNotifications] = useState(mockAdminNotifications);
  const [selectedCity, setSelectedCity] = useState('Hyderabad');
  const bookingRefreshRequestRef = useRef(0);

  const refreshBookings = useCallback(async () => {
    const requestId = ++bookingRefreshRequestRef.current;
    const { data } = await apiClient.get('/bookings');
    const bookingsFromServer = Array.isArray(data) ? data.map(normalizeServerBooking) : data;
    if (requestId === bookingRefreshRequestRef.current && Array.isArray(bookingsFromServer)) setBookings(bookingsFromServer);
    return bookingsFromServer;
  }, []);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || !sessionVerified) return undefined;
    const loadBookings = () => {
      refreshBookings().catch((error) => {
        if (active) addToast(error.message || 'Could not load bookings.', 'error');
      });
    };
    loadBookings();
    window.addEventListener('focus', loadBookings);
    return () => {
      active = false;
      bookingRefreshRequestRef.current += 1;
      window.removeEventListener('focus', loadBookings);
    };
  }, [isAuthenticated, sessionVerified, user?.id, addToast, refreshBookings]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || !sessionVerified) return undefined;
    const roles = user?.roles || (user?.role ? [user.role] : []);
    setCustomerNotifications([]);
    setDesignerNotifications([]);
    setAdminNotifications([]);
    if (roles.includes('customer')) setWishlist([]);
    apiClient.get('/dashboard/notifications').then(({ data }) => {
      if (!active || !Array.isArray(data)) return;
      const items = data.map((item) => normalizeNotification({ ...item, type: String(item.type || 'notification').toLowerCase(), timestamp: item.createdAt, bookingId: item.bookingReference }, roles.includes('designer') ? 'designer' : 'customer'));
      if (roles.includes('customer')) setCustomerNotifications(items);
      if (roles.includes('designer')) setDesignerNotifications(items);
      if (roles.includes('admin')) setAdminNotifications(items);
    }).catch((error) => { if (active) addToast(error.message || 'Could not load notifications.', 'error'); });
    if (roles.includes('customer')) {
      apiClient.get('/customer/wishlist').then(({ data }) => {
        if (active && Array.isArray(data)) setWishlist(data.map((item) => {
          const type = String(item.personalStylistType || item.type).toLowerCase();
          return {
            id: item.id,
            type: type === 'personal_stylist' ? 'designer' : type,
            itemId: item.itemId,
            item: item.item,
            addedAt: item.createdAt,
          };
        }));
      }).catch((error) => { if (active) addToast(error.message || 'Could not load your wishlist.', 'error'); });
    }
    return () => { active = false; };
  }, [isAuthenticated, sessionVerified, user?.id, addToast]);

  const applyServerBooking = useCallback((booking) => {
    const normalized = normalizeServerBooking(booking);
    setBookings((previous) => [normalized, ...previous.filter((item) => item.id !== normalized.id)]);
    return normalized;
  }, []);

  const clearBookingConfirmation = useCallback(() => {
    setBookingConfirmation(null);
  }, []);

  // Real-time location state
  const [userLocation, setUserLocation] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.LOCATION);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.lat && parsed.lng) return parsed;
      }
    } catch (e) {
      console.error('Error loading stored user location', e);
    }
    return DEFAULT_LOCATION;
  });
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const updateUserLocation = useCallback((newLoc) => {
    if (!newLoc || !newLoc.lat || !newLoc.lng) return;
    setUserLocation(newLoc);
    if (newLoc.city) {
      setSelectedCity(newLoc.city);
    }
    try {
      localStorage.setItem(STORAGE_KEYS.LOCATION, JSON.stringify(newLoc));
    } catch (e) {
      console.error('Failed to persist user location', e);
    }
  }, []);

  const detectUserLocation = useCallback(async () => {
    setIsDetectingLocation(true);
    try {
      const position = await getCurrentDevicePosition();
      const geocoded = await reverseGeocodeCoordinates(position.lat, position.lng);
      const fullLocation = {
        ...geocoded,
        accuracy: position.accuracy,
        isDetected: true,
      };
      updateUserLocation(fullLocation);
      addToast(`Detected location: ${fullLocation.formatted}`, 'success');
      setIsDetectingLocation(false);
      return fullLocation;
    } catch (err) {
      setIsDetectingLocation(false);
      const message = err?.message || 'Could not detect current location. Please choose manually.';
      addToast(message, 'warning');
      throw err;
    }
  }, [updateUserLocation, addToast]);

  // Sync bookings to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
    } catch (e) {
      console.error('Failed to persist bookings', e);
    }
  }, [bookings]);

  // Sync notifications to localStorage
  useEffect(() => {
    if (isAuthenticated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_NOTIFS, JSON.stringify(customerNotifications));
      localStorage.setItem(STORAGE_KEYS.DESIGNER_NOTIFS, JSON.stringify(designerNotifications));
    } catch (e) {
      console.error('Failed to persist notifications', e);
    }
  }, [customerNotifications, designerNotifications, isAuthenticated]);

  // Sync wishlist to localStorage
  useEffect(() => {
    if (isAuthenticated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
    } catch (e) {
      console.error('Failed to persist wishlist', e);
    }
  }, [wishlist, isAuthenticated]);

  // Cross-tab sync for bookings & notifications so designer updates reflect in customer views
  useEffect(() => {
    const handleStorage = (event) => {
      try {
        if (event.key === STORAGE_KEYS.BOOKINGS && event.newValue) {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed)) setBookings(parsed);
        } else if (event.key === STORAGE_KEYS.CUSTOMER_NOTIFS && event.newValue) {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed)) {
            setCustomerNotifications(parsed.map((n) => normalizeNotification(n, 'customer')));
          }
        } else if (event.key === STORAGE_KEYS.DESIGNER_NOTIFS && event.newValue) {
          const parsed = JSON.parse(event.newValue);
          if (Array.isArray(parsed)) {
            setDesignerNotifications(parsed.map((n) => normalizeNotification(n, 'designer')));
          }
        }
      } catch (e) {
        console.error('Failed to sync storage updates', e);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleWishlist = useCallback(async (type, itemId, item = {}) => {
    const normalizedType = String(type).toLowerCase();
    const apiType = normalizedType === 'designer' ? 'personal_stylist' : normalizedType;
    const exists = wishlist.find((w) => w.type === normalizedType && w.itemId === itemId);
    if (isAuthenticated) {
      try {
        if (exists) await apiClient.delete(`/customer/wishlist/${encodeURIComponent(apiType)}/${encodeURIComponent(itemId)}`);
        else await apiClient.post('/customer/wishlist', { type: apiType.toUpperCase(), itemId: String(itemId), item });
      } catch (error) { addToast(error.message || 'Could not update your wishlist.', 'error'); return false; }
    }
    setWishlist((prev) => exists ? prev.filter((w) => w.id !== exists.id) : [...prev, { id: `wish-${Date.now()}`, type: normalizedType, itemId, item, addedAt: new Date().toISOString() }]);
    return true;
  }, [wishlist, isAuthenticated, addToast]);

  const isInWishlist = useCallback(
    (type, itemId) => wishlist.some((w) => w.type === type && w.itemId === itemId),
    [wishlist]
  );

  const markNotificationRead = useCallback(async (role, notifId) => {
    if (isAuthenticated) {
      try { await apiClient.patch(`/dashboard/notifications/${encodeURIComponent(notifId)}/read`, {}); }
      catch (error) { addToast(error.message || 'Could not update notification.', 'error'); return; }
    }
    const setter =
      role === 'customer'
        ? setCustomerNotifications
        : role === 'designer'
        ? setDesignerNotifications
        : setAdminNotifications;
    setter((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
  }, [isAuthenticated, addToast]);

  const markAllNotificationsRead = useCallback(async (role) => {
    if (isAuthenticated) {
      try { await apiClient.post('/dashboard/notifications/read-all', {}); }
      catch (error) { addToast(error.message || 'Could not update notifications.', 'error'); return; }
    }
    const setter =
      role === 'customer'
        ? setCustomerNotifications
        : role === 'designer'
        ? setDesignerNotifications
        : setAdminNotifications;
    setter((prev) => prev.map((n) => ({ ...n, read: true })));
  }, [isAuthenticated, addToast]);

  const getUnreadCount = useCallback(
    (role) => {
      const notifs =
        role === 'customer'
          ? customerNotifications
          : role === 'designer'
          ? designerNotifications
          : adminNotifications;
      return notifs.filter((n) => !n.read).length;
    },
    [customerNotifications, designerNotifications, adminNotifications]
  );

  /**
   * 1. CUSTOMER CREATES BOOKING REQUEST
   * Validates via API client, creates booking with 'Pending Approval' status,
   * adds properly timestamped notifications, and triggers confirmation modal.
   */
  const createBookingRequest = useCallback(
    async (draft) => {
      if (isAuthenticated) {
        const designer = draft.designer || {};
        const selectedService = Array.isArray(draft.services) ? draft.services[0] : draft.service;
        const resolvedDesigner = await resolveBookingDesigner(designer, draft.designerId, draft.designerCode);
        const response = await apiClient.post('/bookings', {
          personalStylistId: resolvedDesigner.designerId,
          personalStylistCode: resolvedDesigner.designerCode,
          serviceId: draft.serviceId || (typeof selectedService === 'string' && /^[0-9a-f-]{36}$/i.test(selectedService) ? selectedService : null),
          serviceName: typeof selectedService === 'string' ? selectedService : selectedService?.name,
          date: draft.date,
          time: draft.time || draft.startTime,
          occasion: draft.occasion,
          meetingType: draft.meetingType || 'Mall Styling Session',
          hubKey: draft.hubKey || draft.mall?.id || draft.mall?.hubKey,
          meetingLocation: draft.meetingLocation || draft.mall?.name,
          meetingAddress: draft.meetingAddress || draft.mall?.address,
          meetingPoint: draft.meetingPoint,
          shoppingBudget: draft.shoppingBudget,
          notes: draft.notes || draft.outfitRequirements,
        });
        const saved = applyServerBooking(response.data);
        setBookingConfirmation(saved);
        return saved;
      }
      throw new Error('Sign in with a customer account before requesting a booking.');
      const now = new Date();
      const nowIso = now.toISOString();
      const bookingId = `ZV-${Math.floor(8450 + Math.random() * 1000)}`;
      const designerFee = Number(draft.designerFee || draft.designer?.startingPrice || 999);
      const advanceAmount = Math.round(designerFee * 0.3);
      const remainingAmount = designerFee - advanceAmount;
      const requestedTime = draft.time || draft.startTime || '11:00 AM';
      const requestedDate = draft.date || nowIso.slice(0, 10);
      const venueName =
        draft.meetingLocation ||
        draft.mall?.name ||
        draft.location?.mallName ||
        'Lakeside Fashion Mall';

      const newBooking = {
        id: bookingId,
        customerId: draft.customerId || 'cust-001',
        customerName: draft.customerName || 'Praveen Kumar',
        customerAvatar: draft.customerAvatar || '/images/customer-praveen.png',
        customerPhone: draft.customerPhone || '+91 98765 43210',
        customerEmail: draft.customerEmail || 'praveen.kumar@email.com',
        designerId: draft.designer?.id || draft.designerId || 'des-001',
        designerName: draft.designer?.name || draft.designerName || 'Aarohi Mehta',
        designerAvatar: draft.designer?.avatar || draft.designerAvatar || '/assets/images/designer-aarohi.jpg',
        designerTitle: draft.designer?.title || "Women's & Bridal Styling",
        designerLocation: draft.designer?.location || 'Hyderabad',
        occasion: draft.occasion || 'Wedding',
        service: draft.service || (Array.isArray(draft.services) && draft.services[0]) || 'Bridal Styling',
        services: draft.services || (draft.service ? [draft.service] : ['Bridal Styling']),
        category: draft.category || 'Women',
        preferences: {
          clothingPreference: draft.preferences?.clothingPreference || draft.clothingPreference || 'Contemporary & Occasion Wear',
          preferredStyles: draft.preferences?.preferredStyles || draft.preferredStyles || ['Modern', 'Tailored Regular'],
          colorPreferences: draft.preferences?.colorPreferences || draft.preferredColors || 'Palette tailored to selected occasion',
          outfitRequirements: draft.preferences?.outfitRequirements || draft.outfitRequirements || draft.requirements || 'Occasion ensemble curation',
          specialInstructions: draft.preferences?.specialInstructions || draft.specialInstructions || draft.notes || '',
          referenceImages: draft.preferences?.referenceImages || draft.referenceImages || [],
        },
        shoppingBudget: draft.shoppingBudget || 'Up to ₹50,000',
        designerFee,
        advanceAmount,
        remainingAmount,
        date: requestedDate,
        time: requestedTime,
        startTime: requestedTime,
        endTime: draft.endTime || '01:00 PM',
        duration: draft.duration || 2,
        meetingType: draft.meetingType || 'Mall Styling Session',
        meetingLocation: venueName,
        locationType: draft.locationType || (draft.meetingType === 'Online Consultation' ? 'online' : draft.meetingType === 'Designer Studio' ? 'studio' : 'mall'),
        mall: draft.mall || { name: venueName, locality: draft.designer?.location || 'Hyderabad' },
        meetingPoint: draft.meetingPoint || 'Fashion Lounge, Ground Floor',
        notes: draft.notes || draft.outfitRequirements || '',
        status: 'Pending Approval',
        paymentStatus: 'Unpaid',
        timeline: [
          {
            step: 'Request Submitted',
            date: now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
            time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
            completed: true,
          },
          { step: 'Personal Stylist Approval', date: 'Pending personal stylist review', completed: false, active: true },
          { step: '30% Advance Payment', date: 'Awaiting approval', completed: false },
          { step: 'Styling Session', date: formatDate(requestedDate, requestedDate), completed: false },
          { step: 'Completed', date: '', completed: false },
        ],
        createdAt: nowIso,
        submittedAt: nowIso,
      };

      const response = await apiClient.post('/bookings', newBooking);
      if (!response || response.status >= 400) {
        throw new Error(response?.error || 'Failed to submit booking request. Please try again.');
      }

      setBookings((prev) => [newBooking, ...prev]);

      // Notify Designer
      const designerNotif = {
        id: `notif-des-${Date.now()}`,
        type: 'booking',
        role: 'designer',
        title: 'New Booking Request!',
        message: `${newBooking.customerName} submitted a booking request (#${newBooking.id}) for ${newBooking.occasion} on ${formatDate(newBooking.date, newBooking.date)} at ${newBooking.startTime}.`,
        timestamp: nowIso,
        read: false,
        bookingId: newBooking.id,
        link: '/personal-stylist/booking-requests',
      };
      setDesignerNotifications((prev) => [designerNotif, ...prev]);

      // Notify Customer
      const customerNotif = {
        id: `notif-cust-${Date.now() + 1}`,
        type: 'booking',
        role: 'customer',
        title: 'Booking Request Submitted',
        message: `Your request (#${newBooking.id}) with ${newBooking.designerName} for ${formatDate(newBooking.date, newBooking.date)} at ${newBooking.startTime} is pending Personal Stylist approval.`,
        timestamp: nowIso,
        read: false,
        bookingId: newBooking.id,
        link: `/customer/bookings/${newBooking.id}`,
      };
      setCustomerNotifications((prev) => [customerNotif, ...prev]);

      setBookingConfirmation(newBooking);
      return newBooking;
    },
    [isAuthenticated, applyServerBooking]
  );

  const createGroupBookingRequests = useCallback(
    async (draft, designerIds) => {
      if (!isAuthenticated) {
        throw new Error('Sign in with a customer account before requesting a booking.');
      }
      const selectedService = Array.isArray(draft.services) ? draft.services[0] : draft.service;
      const response = await apiClient.post('/bookings/group', {
        personalStylistIds: designerIds,
        serviceName: typeof selectedService === 'string' ? selectedService : selectedService?.name,
        date: draft.date,
        time: draft.time || draft.startTime,
        occasion: draft.occasion,
        meetingType: draft.meetingType || 'Mall Styling Session',
        hubKey: draft.hubKey || draft.mall?.id || draft.mall?.hubKey,
        meetingLocation: draft.meetingLocation || draft.mall?.name,
        meetingAddress: draft.meetingAddress || draft.mall?.address,
        meetingPoint: draft.meetingPoint,
        shoppingBudget: draft.shoppingBudget,
        notes: draft.notes || draft.outfitRequirements,
      });
      const createdList = Array.isArray(response.data) ? response.data.map(normalizeServerBooking) : [];
      createdList.forEach((b) => applyServerBooking(b));
      if (createdList[0]) setBookingConfirmation(createdList[0]);
      return createdList;
    },
    [isAuthenticated, applyServerBooking]
  );

  /**
   * 2. DESIGNER ACCEPTS REQUEST
   * Status changes to 'Awaiting Payment'. Makes 30% advance payable by customer.
   */
  const acceptBookingRequest = useCallback(
    async (bookingId) => {
      if (isAuthenticated) {
        try { const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/accept`, {}); return applyServerBooking(data); }
        catch (error) { addToast(error.message || 'Could not accept this booking.', 'error'); return null; }
      }
      const nowIso = new Date().toISOString();
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== bookingId) return b;
          return {
            ...b,
            status: 'Awaiting Payment',
            updatedAt: nowIso,
            timeline: (b.timeline || []).map((item) => {
              if (['Designer Confirmation', 'Designer Approval', 'Personal Stylist Confirmation', 'Personal Stylist Approval'].includes(item.step)) {
                return { ...item, date: 'Accepted just now', completed: true, active: false };
              }
              if (item.step === '30% Advance Payment') {
                return { ...item, date: 'Ready to pay (30%)', active: true };
              }
              return item;
            }),
          };
        })
      );

      const target = bookings.find((b) => b.id === bookingId);
      const designerName = target?.designerName || 'Your Personal Stylist';

      // Notify Customer
      const notif = {
        id: `notif-cust-${Date.now()}`,
        type: 'booking',
        role: 'customer',
        title: 'Booking Request Accepted! 🎉',
        message: `${designerName} accepted your request (#${bookingId}) for ${target?.occasion || 'Styling'}. Pay 30% advance (₹${target?.advanceAmount || 300}) to confirm your booking.`,
        timestamp: nowIso,
        read: false,
        bookingId,
        link: `/customer/bookings/${bookingId}`,
      };
      setCustomerNotifications((prev) => [notif, ...prev]);

      addToast(`Accepted booking #${bookingId}! Customer notified to pay 30% advance.`, 'success');
    },
    [bookings, addToast, isAuthenticated, applyServerBooking]
  );

  /**
   * 3. DESIGNER REJECTS REQUEST
   */
  const rejectBookingRequest = useCallback(
    async (bookingId, reason = 'Schedule unavailable') => {
      if (isAuthenticated) {
        try { const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/decline`, { reason }); return applyServerBooking(data); }
        catch (error) { addToast(error.message || 'Could not decline this booking.', 'error'); return null; }
      }
      const nowIso = new Date().toISOString();
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== bookingId) return b;
          return {
            ...b,
            status: 'Declined',
            declineReason: reason,
            updatedAt: nowIso,
            timeline: (b.timeline || []).map((item) => {
              if (['Designer Confirmation', 'Designer Approval', 'Personal Stylist Confirmation', 'Personal Stylist Approval'].includes(item.step)) {
                return { ...item, date: `Declined: ${reason}`, completed: false, active: false };
              }
              return item;
            }),
          };
        })
      );

      const target = bookings.find((b) => b.id === bookingId);
      const notif = {
        id: `notif-cust-${Date.now()}`,
        type: 'booking',
        role: 'customer',
        title: 'Booking Request Update',
        message: `${target?.designerName || 'Your Personal Stylist'} was unable to accept booking #${bookingId}: ${reason}`,
        timestamp: nowIso,
        read: false,
        bookingId,
        link: `/customer/bookings/${bookingId}`,
      };
      setCustomerNotifications((prev) => [notif, ...prev]);

      addToast(`Booking #${bookingId} has been declined.`, 'info');
    },
    [bookings, addToast, isAuthenticated, applyServerBooking]
  );

  /**
   * 4. DESIGNER PROPOSES ALTERNATIVE DATE/TIME
   */
  const proposeAlternativeSlot = useCallback(
    async (bookingId, proposedDate, proposedTime, note = '') => {
      if (isAuthenticated) {
        try { const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/propose`, { date: proposedDate, time: proposedTime, note }); return applyServerBooking(data); }
        catch (error) { addToast(error.message || 'Could not propose that time.', 'error'); return null; }
      }
      const nowIso = new Date().toISOString();
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== bookingId) return b;
          return {
            ...b,
            status: 'Alternative Proposed',
            proposedDate,
            proposedTime,
            designerNote: note,
            updatedAt: nowIso,
            timeline: (b.timeline || []).map((item) => {
              if (['Designer Confirmation', 'Designer Approval', 'Personal Stylist Confirmation', 'Personal Stylist Approval'].includes(item.step)) {
                return { ...item, date: `Alternative suggested: ${proposedDate} at ${proposedTime}`, active: true };
              }
              return item;
            }),
          };
        })
      );

      const target = bookings.find((b) => b.id === bookingId);
      const notif = {
        id: `notif-cust-${Date.now()}`,
        type: 'booking',
        role: 'customer',
        title: 'Alternative Slot Proposed',
        message: `${target?.designerName || 'Your Personal Stylist'} suggested an alternative slot for #${bookingId}: ${formatDate(proposedDate, proposedDate)} at ${proposedTime}.`,
        timestamp: nowIso,
        read: false,
        bookingId,
        link: `/customer/bookings/${bookingId}`,
      };
      setCustomerNotifications((prev) => [notif, ...prev]);

      addToast(`Alternative slot proposed for booking #${bookingId}.`, 'success');
    },
    [bookings, addToast, isAuthenticated, applyServerBooking]
  );

  const acceptBookingProposal = useCallback(async (bookingId) => {
    if (isAuthenticated) {
      try { const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/accept-proposal`, {}); return applyServerBooking(data); }
      catch (error) { addToast(error.message || 'Could not accept the proposed time.', 'error'); return null; }
    }
    setBookings((previous) => previous.map((booking) => booking.id === bookingId ? { ...booking, status: 'Awaiting Payment' } : booking));
  }, [isAuthenticated, applyServerBooking, addToast]);

  /**
   * 5. CUSTOMER PAYS 30% ADVANCE PAYMENT
   * Only accessible AFTER designer confirms. Changes status to 'Confirmed'.
   */
  const payAdvancePayment = useCallback(
    async (bookingId, paymentAttemptId, outcome = 'SUCCESS') => {
      if (!isAuthenticated || !paymentAttemptId) {
        addToast('Sign in and start a server payment attempt before completing checkout.', 'error');
        return null;
      }
      try {
        const { data } = await apiClient.post(`/demo/booking-payments/${encodeURIComponent(paymentAttemptId)}/result`, { simulationOutcome: outcome });
        if (data.booking) applyServerBooking(data.booking);
        return data;
      } catch (error) {
        addToast(error.message || 'The payment result could not be confirmed by the server.', 'error');
        return null;
      }
    },
    [addToast, isAuthenticated, applyServerBooking]
  );

  /**
   * 6. CANCEL BOOKING
   */
  const cancelBooking = useCallback(
    async (
      bookingId,
      reason = 'Customer requested cancellation',
      refundMethod = 'BANK',
      idempotencyKey = null,
      emergencyRequest = false
    ) => {
      if (isAuthenticated) {
        try {
          const headers = idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined;
          const { data } = await apiClient.post(
            `/bookings/${encodeURIComponent(bookingId)}/cancel`,
            { reason, refundMethod, idempotencyKey, emergencyRequest },
            headers ? { headers } : undefined
          );
          return applyServerBooking(data);
        } catch (error) {
          addToast(error.message || 'Could not cancel this booking.', 'error');
          return null;
        }
      }
      const nowIso = new Date().toISOString();
      const target = bookings.find((b) => b.id === bookingId);
      const paidAdvance = Number(target?.paidAdvanceAmount || 0);
      const paidBalance = Number(target?.paidBalanceAmount || 0);
      const paymentStatus = String(target?.paymentStatus || '').toLowerCase();
      const hasVerifiedPayment = paidAdvance + paidBalance > 0
        || ['advance paid (30%)', 'fully paid', 'paid', 'successful'].includes(paymentStatus);
      const refundAmount = paidAdvance + paidBalance
        || (paymentStatus.includes('advance')
          ? Number(target?.advanceAmount || 0)
          : hasVerifiedPayment ? Number(target?.designerFee || target?.amount || 0) : 0);
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== bookingId) return b;
          return {
            ...b,
            status: 'Cancelled',
            cancelReason: reason,
            updatedAt: nowIso,
            paymentStatus: refundAmount > 0 ? 'Refund Due' : 'Cancelled',
          };
        })
      );

      const custNotif = {
        id: `notif-cust-${Date.now()}`,
        type: 'booking',
        role: 'customer',
        title: 'Booking Cancelled',
        message: `Booking #${bookingId} with ${target?.designerName || 'Personal Stylist'} has been cancelled.`,
        timestamp: nowIso,
        read: false,
        bookingId,
        link: `/customer/bookings/${bookingId}`,
      };
      setCustomerNotifications((prev) => [custNotif, ...prev]);
      if (refundAmount > 0) {
        setCustomerNotifications((prev) => [{
          id: `notif-refund-${Date.now()}`,
          type: 'payment',
          role: 'customer',
          title: 'Refund Request Submitted',
          message: `A refund request for ₹${refundAmount.toFixed(2)} for booking #${bookingId} is awaiting admin review.`,
          timestamp: nowIso,
          read: false,
          bookingId,
          link: `/customer/bookings/${bookingId}`,
        }, ...prev]);
      }

      addToast(`Booking #${bookingId} cancelled.`, 'info');
    },
    [bookings, addToast, isAuthenticated, applyServerBooking]
  );

  /**
   * 7. COMPLETE SESSION (Designer marks complete)
   */
  const completeBooking = useCallback(
    async (bookingId) => {
      if (isAuthenticated) {
        try { const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/complete`, {}); return applyServerBooking(data); }
        catch (error) { addToast(error.message || 'Could not complete this booking.', 'error'); return null; }
      }
      const nowIso = new Date().toISOString();
      const target = bookings.find((b) => b.id === bookingId);
      const completionFee = Number(target?.designerFee || target?.amount || 999);
      const completionBalance = Number(target?.remainingAmount || completionFee - Math.round(completionFee * 0.3));
      const fullyPaid = ['paid', 'fully paid', 'successful'].includes(String(target?.paymentStatus || '').toLowerCase());
      const balanceDue = fullyPaid ? 0 : Math.max(0, completionBalance - Number(target?.paidBalanceAmount || 0));
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== bookingId) return b;
          const paidBalanceAmount = Number(b.paidBalanceAmount || 0);
          return {
            ...b,
            status: 'Completed',
            paymentStatus: b.paymentStatus || 'Unpaid',
            totalPaid: b.totalPaid || Number(b.paidAdvanceAmount || 0) + paidBalanceAmount,
            updatedAt: nowIso,
            timeline: (b.timeline || []).map((item) => ({ ...item, completed: true, active: false })),
          };
        })
      );

      const custNotif = {
        id: `notif-cust-${Date.now()}`,
        type: 'booking',
        role: 'customer',
        title: balanceDue > 0 ? 'Session Completed — Balance Due' : 'Session Completed',
        message: balanceDue > 0
          ? `Your styling session #${bookingId} with ${target?.designerName || 'your Personal Stylist'} is complete. Pay the remaining ₹${balanceDue.toFixed(2)} balance to finish your booking payment.`
          : `Your styling session #${bookingId} with ${target?.designerName || 'your Personal Stylist'} is marked as completed.`,
        timestamp: nowIso,
        read: false,
        bookingId,
        link: balanceDue > 0
          ? `/customer/checkout?bookingReference=${encodeURIComponent(bookingId)}&stage=BALANCE`
          : `/customer/bookings/${bookingId}`,
      };
      setCustomerNotifications((prev) => [custNotif, ...prev]);

      addToast(`Styling session #${bookingId} marked as completed!`, 'success');
    },
    [bookings, addToast, isAuthenticated, applyServerBooking]
  );

  /**
   * 8. RESCHEDULE SESSION
   */
  const rescheduleBooking = useCallback(
    async (bookingId, newDate, newTime, note = 'Customer requested a reschedule.') => {
      if (isAuthenticated) {
        try {
          const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/request-reschedule`, {
            date: newDate,
            time: newTime,
            note,
          });
          applyServerBooking(data);
          addToast('Reschedule request sent to the stylist.', 'success');
          return data;
        } catch (error) {
          addToast(error.message || 'Could not request rescheduling.', 'error');
          return null;
        }
      }
      const nowIso = new Date().toISOString();
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== bookingId) return b;
          return {
            ...b,
            date: newDate,
            time: newTime,
            startTime: newTime,
            status: 'Rescheduled',
            updatedAt: nowIso,
          };
        })
      );

      const custNotif = {
        id: `notif-cust-${Date.now()}`,
        type: 'booking',
        role: 'customer',
        title: 'Booking Rescheduled',
        message: `Booking #${bookingId} rescheduled to ${formatDate(newDate, newDate)} at ${newTime}.`,
        timestamp: nowIso,
        read: false,
        bookingId,
        link: `/customer/bookings/${bookingId}`,
      };
      setCustomerNotifications((prev) => [custNotif, ...prev]);

      addToast('Booking successfully rescheduled! Stylist notified.', 'success');
    },
    [addToast]
  );

  const decideRescheduleRequest = useCallback(
    async (bookingId, approve, note = '') => {
      try {
        const { data } = await apiClient.post(
          `/bookings/${encodeURIComponent(bookingId)}/reschedule-decision`,
          { approve, note }
        );
        applyServerBooking(data);
        addToast(approve ? 'Reschedule request approved.' : 'Reschedule request declined.', 'info');
        return data;
      } catch (error) {
        addToast(error.message || 'Could not process reschedule decision.', 'error');
        return null;
      }
    },
    [addToast, applyServerBooking]
  );

  const checkInBooking = useCallback(
    async (bookingId) => {
      try {
        const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/check-in`, {});
        applyServerBooking(data);
        addToast('Checked in at the venue. Customer notified.', 'success');
        return data;
      } catch (error) {
        addToast(error.message || 'Could not record check-in.', 'error');
        return null;
      }
    },
    [addToast, applyServerBooking]
  );

  const reportBookingNoShow = useCallback(
    async (bookingId, note = '') => {
      try {
        const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/no-show-report`, { note });
        applyServerBooking(data);
        addToast('No-show report submitted.', 'info');
        return data;
      } catch (error) {
        addToast(error.message || 'Could not submit no-show report.', 'error');
        return null;
      }
    },
    [addToast, applyServerBooking]
  );

  const selectGroupStylist = useCallback(
    async (bookingId) => {
      try {
        const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/select-stylist`, {});
        await refreshBookings();
        addToast('Stylist confirmed for this booking group; alternative requests released.', 'success');
        return data;
      } catch (error) {
        addToast(error.message || 'Could not confirm group selection.', 'error');
        return null;
      }
    },
    [addToast, refreshBookings]
  );

  const fetchCancellationEligibility = useCallback(async (bookingId) => {
    const { data } = await apiClient.get(`/bookings/${encodeURIComponent(bookingId)}/cancellation-eligibility`);
    return data;
  }, []);

  const fetchBookingRefunds = useCallback(async (bookingId) => {
    const { data } = await apiClient.get(`/bookings/${encodeURIComponent(bookingId)}/refunds`);
    return Array.isArray(data) ? data : [];
  }, []);

  const fetchReassignmentOptions = useCallback(async (bookingId) => {
    const { data } = await apiClient.get(`/bookings/${encodeURIComponent(bookingId)}/reassignment-options`);
    return Array.isArray(data) ? data : [];
  }, []);

  const chooseReassignmentRecovery = useCallback(
    async (bookingId, payload) => {
      try {
        const { data } = await apiClient.post(`/bookings/${encodeURIComponent(bookingId)}/reassignment-choice`, payload);
        await refreshBookings();
        addToast(
          payload.choice === 'REASSIGN'
            ? 'Free reassignment confirmed with your existing advance.'
            : 'Full advance refund choice recorded.',
          'success'
        );
        return data;
      } catch (error) {
        addToast(error.message || 'Could not submit recovery choice.', 'error');
        return null;
      }
    },
    [addToast, refreshBookings]
  );

  return (
    <AppContext.Provider
      value={{
        toasts,
        addToast,
        removeToast,
        wishlist,
        toggleWishlist,
        isInWishlist,
        bookings,
        refreshBookings,
        bookingConfirmation,
        clearBookingConfirmation,
        createBookingRequest,
        createGroupBookingRequests,
        acceptBookingRequest,
        rejectBookingRequest,
        proposeAlternativeSlot,
        acceptBookingProposal,
        payAdvancePayment,
        cancelBooking,
        completeBooking,
        rescheduleBooking,
        decideRescheduleRequest,
        checkInBooking,
        reportBookingNoShow,
        selectGroupStylist,
        fetchCancellationEligibility,
        fetchBookingRefunds,
        fetchReassignmentOptions,
        chooseReassignmentRecovery,
        customerNotifications,
        designerNotifications,
        adminNotifications,
        markNotificationRead,
        markAllNotificationsRead,
        getUnreadCount,
        selectedCity,
        setSelectedCity,
        userLocation,
        updateUserLocation,
        detectUserLocation,
        isDetectingLocation,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
