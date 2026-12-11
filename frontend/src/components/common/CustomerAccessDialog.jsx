import { Link } from 'react-router-dom';
import { LockKeyhole, ArrowRight } from 'lucide-react';
import Modal from './Modal';
import { designerDestination, withReturnTo } from '../../utils/authNavigation';

export default function CustomerAccessDialog({ designer, intent = 'details', isOpen, onClose }) {
  const returnTo = designerDestination(designer.id, intent);
  const actionText = intent === 'booking'
<<<<<<< HEAD
    ? 'Sign in to continue to a booking with this personal stylist.'
    : intent === 'favorite'
      ? 'Sign in to save this personal stylist to your favorites.'
=======
    ? 'Sign in with a customer account to book a session with this personal stylist.'
    : intent === 'favorite'
      ? 'Sign in with a customer account to save this personal stylist to your wishlist.'
>>>>>>> 1367b7ddc271defa6727c250f4588a7aa7c0e7c8
      : 'Sign in to see this personal stylist’s full profile, portfolio, services and reviews.';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Continue with a Customer Account" maxWidth="480px">
      <div className="zorevi-access-dialog">
        <div className="zorevi-access-dialog__icon" aria-hidden="true"><LockKeyhole size={21} /></div>
        <p>{actionText}</p>
        <p className="zorevi-access-dialog__note">
          You’ll return directly to {designer.name} after signing in or creating your free Zorevi account.
        </p>
        <div className="zorevi-access-dialog__actions">
          <Link className="zorevi-btn zorevi-btn--primary zorevi-btn--full" to={withReturnTo('/customer/register', returnTo)}>
            Create Customer Account <ArrowRight size={16} />
          </Link>
          <Link className="zorevi-btn zorevi-btn--outline zorevi-btn--full" to={withReturnTo('/customer/login', returnTo)}>
            Sign In
          </Link>
          <button type="button" className="zorevi-btn zorevi-btn--quiet zorevi-btn--full" onClick={onClose}>
            Continue Exploring
          </button>
        </div>
      </div>
    </Modal>
  );
}
