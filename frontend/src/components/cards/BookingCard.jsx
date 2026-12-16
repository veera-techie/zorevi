import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, MessageSquare } from 'lucide-react';
import Badge from '../common/Badge';
import GlobalProfileImage from '../common/GlobalProfileImage';
import './Cards.css';

export default function BookingCard({
  booking,
  role = 'customer',
  onCancel,
  onReschedule,
}) {
  const isCustomer = role === 'customer';
  const personName = isCustomer ? booking.designerName : booking.customerName;
  const personAvatar = isCustomer ? booking.designerAvatar : booking.customerAvatar;
  const personId = isCustomer ? booking.designerId : booking.customerId;
  const detailsUrl = isCustomer
    ? `/customer/bookings/${booking.id}`
    : `/personal-stylist/bookings/${booking.id}`;
  const chatUrl = isCustomer
    ? `/customer/bookings/${booking.id}/messages`
    : `/personal-stylist/bookings/${booking.id}/messages`;

  const getBadgeVariant = (status) => {
    switch (status) {
      case 'Confirmed': return 'confirmed';
      case 'Pending': return 'pending';
      case 'Upcoming': return 'upcoming';
      case 'Completed': return 'completed';
      case 'Cancelled': return 'cancelled';
      default: return 'default';
    }
  };

  return (
    <div className="zorevi-booking-card">
      <div className="zorevi-booking-card__left">
        <GlobalProfileImage
          userId={personId}
          fallbackImage={personAvatar || (isCustomer ? '/images/aarohi-portrait.png' : '/images/customer-praveen.png')}
          alt={personName}
          className="zorevi-booking-card__avatar"
        />
        <div className="zorevi-booking-card__info">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <h4>{booking.service}</h4>
            <Badge variant={getBadgeVariant(booking.status)} size="sm">
              {booking.status}
            </Badge>
          </div>

          <div className="zorevi-booking-card__meta">
            <span>
              <strong>{isCustomer ? 'Personal Stylist:' : 'Customer:'}</strong> {personName}
            </span>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={13} /> {booking.date}
            </span>
            <span>•</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={13} /> {booking.startTime}
            </span>
            {booking.location?.mallName && (
              <>
                <span>•</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={13} /> {booking.location.mallName}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="zorevi-booking-card__actions">
        {booking.status === 'Confirmed' && (
          <Link to={chatUrl} className="zorevi-btn zorevi-btn--outline zorevi-btn--sm">
            <MessageSquare size={14} /> Chat
          </Link>
        )}

        <Link to={detailsUrl} onClick={() => window.scrollTo(0, 0)} className="zorevi-btn zorevi-btn--primary zorevi-btn--sm">
          View Details
        </Link>

        {booking.status === 'Pending' && onCancel && (
          <button
            className="zorevi-btn zorevi-btn--ghost zorevi-btn--sm"
            onClick={() => onCancel(booking.id)}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}

