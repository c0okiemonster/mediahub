import React, { useEffect, useState } from 'react';
import { 
  MessageSquare, 
  RefreshCw, 
  Check,
  X,
  Clock,
  Tv,
  Film,
  User
} from 'lucide-react';
import { useStore } from '../services/store';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

const statusLabels = {
  1: 'Pending',
  2: 'Approved',
  3: 'Declined',
  4: 'Available'
};

const statusStyles = {
  1: 'badge-warning',
  2: 'badge-info',
  3: 'badge-danger',
  4: 'badge-success'
};

function RequestCard({ request, onApprove, onDecline }) {
  const isPending = request.status === 1;
  const media = request.media;
  const type = request.type === 'movie' ? 'movie' : 'tv';

  return (
    <div className="card-hover">
      <div className="flex gap-4">
        {/* Poster */}
        <div className="w-20 h-28 bg-dark-700 rounded-lg overflow-hidden flex-shrink-0">
          {media?.posterPath ? (
            <img
              src={`https://image.tmdb.org/t/p/w200${media.posterPath}`}
              alt={media.title || media.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              {type === 'movie' ? (
                <Film className="w-6 h-6 text-gray-600" />
              ) : (
                <Tv className="w-6 h-6 text-gray-600" />
              )}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-white truncate">
                {media?.title || media?.name || 'Unknown'}
              </h3>
              <p className="text-sm text-gray-400">
                {type === 'movie' ? 'Movie' : 'TV Series'} • {media?.releaseDate?.slice(0, 4) || media?.firstAirDate?.slice(0, 4)}
              </p>
            </div>
            <span className={clsx('badge', statusStyles[request.status])}>
              {statusLabels[request.status]}
            </span>
          </div>

          {/* Requester */}
          <div className="flex items-center gap-2 mt-3 text-sm text-gray-400">
            <User className="w-4 h-4" />
            <span>{request.requestedBy?.displayName || request.requestedBy?.email || 'Unknown'}</span>
            <span>•</span>
            <Clock className="w-4 h-4" />
            <span>{formatDistanceToNow(new Date(request.createdAt), { addSuffix: true })}</span>
          </div>

          {/* Actions */}
          {isPending && (
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => onApprove(request.id)}
                className="btn-success text-xs py-1.5"
              >
                <Check className="w-3 h-3" />
                Approve
              </button>
              <button
                onClick={() => onDecline(request.id)}
                className="btn-danger text-xs py-1.5"
              >
                <X className="w-3 h-3" />
                Decline
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Requests() {
  const { requests, loading, fetchRequests, approveRequest, declineRequest } = useStore();
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchRequests();
  }, []);

  const filteredRequests = requests.filter(r => {
    if (filter === 'all') return true;
    if (filter === 'pending') return r.status === 1;
    if (filter === 'approved') return r.status === 2;
    if (filter === 'available') return r.status === 4;
    return true;
  });

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === 1).length,
    approved: requests.filter(r => r.status === 2).length,
    available: requests.filter(r => r.status === 4).length
  };

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Requests</h1>
          <p className="text-gray-400 mt-1">
            {stats.pending} pending • {stats.approved} approved • {stats.available} available
          </p>
        </div>
        <button
          onClick={fetchRequests}
          className="btn-secondary"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        {['all', 'pending', 'approved', 'available'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              'px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors',
              filter === f
                ? 'bg-accent-primary text-white'
                : 'bg-dark-700 text-gray-400 hover:text-white'
            )}
          >
            {f}
            {f === 'pending' && stats.pending > 0 && (
              <span className="ml-2 px-1.5 py-0.5 text-xs bg-accent-warning rounded-full">
                {stats.pending}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Requests List */}
      <div className="space-y-4">
        {filteredRequests.map(request => (
          <RequestCard
            key={request.id}
            request={request}
            onApprove={approveRequest}
            onDecline={declineRequest}
          />
        ))}
      </div>

      {filteredRequests.length === 0 && (
        <div className="text-center py-12">
          <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-500">No requests found</p>
        </div>
      )}
    </div>
  );
}

export default Requests;
