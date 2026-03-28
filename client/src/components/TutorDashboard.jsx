import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './../styles/TutorDashboard.css';
import SearchBar from './SearchBar';
import { useLanguage } from '../contexts/LanguageContext';

// Use logo from public directory
const hcmutLogo = '/hcmut_logo.png';

// Helper functions
const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

const TutorDashboard = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [activeTab, setActiveTab] = useState('pending');
    const [bookingRequests, setBookingRequests] = useState({
        pending: [],
        confirmed: [],
        completed: [],
        cancelled: []
    });
    const [stats, setStats] = useState({
        pending: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0
    });
    const [processingId, setProcessingId] = useState(null);
    const [loading, setLoading] = useState(true);
    
    // Cập nhật đồng hồ mỗi giây
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Fetch tutor booking requests
    const fetchTutorRequests = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            console.log('No token found, user needs to login');
            navigate('/login');
            return;
        }

        setLoading(true);
        try {
            const response = await fetch('http://localhost:5000/api/bookings/tutor-requests', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    setBookingRequests({
                        pending: data.data.pending || [],
                        confirmed: data.data.confirmed || [],
                        completed: data.data.completed || [],
                        cancelled: data.data.cancelled || []
                    });
                    setStats(data.stats || {
                        pending: 0,
                        confirmed: 0,
                        completed: 0,
                        cancelled: 0
                    });
                }
            } else if (response.status === 403) {
                // Not a tutor
                alert('Bạn không có quyền truy cập trang này');
                navigate('/dashboard');
            } else {
                console.error('Failed to fetch tutor requests');
            }
        } catch (error) {
            console.error('Error fetching tutor requests:', error);
        } finally {
            setLoading(false);
        }
    }, [navigate]);

    useEffect(() => {
        fetchTutorRequests();
    }, [fetchTutorRequests]);

    // Handle approve booking
    const handleApproveBooking = async (bookingId) => {
        if (!window.confirm('Bạn có chắc muốn chấp nhận yêu cầu này?')) {
            return;
        }

        setProcessingId(bookingId);
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'confirmed',
                    notes: 'Đã được tutor chấp nhận'
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                alert('Đã chấp nhận yêu cầu thành công!');
                fetchTutorRequests();
                // Dispatch event để mentee dashboard cập nhật (cross-tab)
                localStorage.setItem('bookingStatusChanged', Date.now().toString());
                window.dispatchEvent(new CustomEvent('bookingStatusChanged'));
            } else {
                alert(data.message || 'Không thể chấp nhận yêu cầu. Vui lòng thử lại.');
            }
        } catch (error) {
            console.error('Error approving booking:', error);
            alert('Đã xảy ra lỗi khi xử lý yêu cầu.');
        } finally {
            setProcessingId(null);
        }
    };

    // Handle reject booking
    const handleRejectBooking = async (bookingId) => {
        const reason = window.prompt('Vui lòng nhập lý do từ chối:');
        if (!reason) {
            return;
        }

        setProcessingId(bookingId);
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`http://localhost:5000/api/bookings/${bookingId}/status`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: 'rejected',
                    notes: reason
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                alert('Đã từ chối yêu cầu.');
                fetchTutorRequests();
                // Dispatch event để mentee dashboard cập nhật (cross-tab)
                localStorage.setItem('bookingStatusChanged', Date.now().toString());
                window.dispatchEvent(new CustomEvent('bookingStatusChanged'));
            } else {
                alert(data.message || 'Không thể từ chối yêu cầu. Vui lòng thử lại.');
            }
        } catch (error) {
            console.error('Error rejecting booking:', error);
            alert('Đã xảy ra lỗi khi xử lý yêu cầu.');
        } finally {
            setProcessingId(null);
        }
    };

    // Get current list based on active tab
    const getCurrentList = () => {
        return bookingRequests[activeTab] || [];
    };

    // Handle logout
    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
        <div className="tutor-dashboard-page">
            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-left">
                    <img src={hcmutLogo} alt="Logo HCMUT" className="navbar-logo" />
                    <div className="navbar-university-names">
                        <p className="navbar-main-name">{t('vnuHcm')}</p>
                        <p className="navbar-sub-name">{t('hcmut')}</p>
                    </div>
                </div>

                <div className="navbar-center">
                    <SearchBar />
                </div>

                <div className="navbar-right">
                    <button className="notification-btn" title={t('notificationBtn')}>
                        🔔
                        {stats.pending > 0 && (
                            <span className="notification-badge">{stats.pending}</span>
                        )}
                    </button>
                    <button className="message-btn" title={t('messageBtn')}>
                        💬
                    </button>
                    <div className="analog-clock">
                        <div className="clock-face">
                            <div 
                                className="hour-hand" 
                                style={{
                                    transform: `rotate(${(currentTime.getHours() % 12) * 30 + currentTime.getMinutes() * 0.5}deg)`
                                }}
                            ></div>
                            <div 
                                className="minute-hand" 
                                style={{
                                    transform: `rotate(${currentTime.getMinutes() * 6}deg)`
                                }}
                            ></div>
                            <div 
                                className="second-hand" 
                                style={{
                                    transform: `rotate(${currentTime.getSeconds() * 6}deg)`
                                }}
                            ></div>
                            <div className="clock-center"></div>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Sidebar Menu */}
            <div 
                className={`sidebar ${isMenuExpanded ? 'expanded' : ''}`}
                onMouseEnter={() => setIsMenuExpanded(true)}
                onMouseLeave={() => setIsMenuExpanded(false)}
            >
                <div className="menu-item active">
                    <span className="menu-icon">🏠</span>
                    <span className="menu-text">Dashboard</span>
                </div>
                <div className="menu-item" onClick={() => navigate('/courses')}>
                    <span className="menu-icon">📚</span>
                    <span className="menu-text">{t('courses')}</span>
                </div>
                <div className="menu-item" onClick={() => navigate('/schedule')}>
                    <span className="menu-icon">📅</span>
                    <span className="menu-text">{t('schedule')}</span>
                </div>
                <div className="menu-item">
                    <span className="menu-icon">⭐</span>
                    <span className="menu-text">{t('reviews')}</span>
                </div>
                <div className="menu-item" onClick={() => navigate('/settings')}>
                    <span className="menu-icon">⚙️</span>
                    <span className="menu-text">{t('settings')}</span>
                </div>
                <div className="menu-item logout" onClick={handleLogout}>
                    <span className="menu-icon">🚪</span>
                    <span className="menu-text">Đăng xuất</span>
                </div>
            </div>

            {/* Main Content */}
            <main className="main-content">
                <div className="welcome-section">
                    <h1 className="welcome-title">👨‍🏫 Tutor Dashboard</h1>
                    <p className="welcome-subtitle">Quản lý các yêu cầu đặt lịch từ học viên</p>
                </div>

                {/* Stats Boxes */}
                <div className="stats-container">
                    <div 
                        className={`stat-box ${activeTab === 'pending' ? 'active' : ''}`}
                        onClick={() => setActiveTab('pending')}
                    >
                        <div className="stat-number pending">{stats.pending}</div>
                        <div className="stat-label">Chờ duyệt</div>
                        <div className="stat-description">Yêu cầu đang chờ xác nhận</div>
                    </div>
                    <div 
                        className={`stat-box ${activeTab === 'confirmed' ? 'active' : ''}`}
                        onClick={() => setActiveTab('confirmed')}
                    >
                        <div className="stat-number confirmed">{stats.confirmed}</div>
                        <div className="stat-label">Đã duyệt</div>
                        <div className="stat-description">Yêu cầu đã xác nhận</div>
                    </div>
                    <div 
                        className={`stat-box ${activeTab === 'completed' ? 'active' : ''}`}
                        onClick={() => setActiveTab('completed')}
                    >
                        <div className="stat-number completed">{stats.completed}</div>
                        <div className="stat-label">Hoàn thành</div>
                        <div className="stat-description">Khóa học đã hoàn thành</div>
                    </div>
                    <div 
                        className={`stat-box ${activeTab === 'cancelled' ? 'active' : ''}`}
                        onClick={() => setActiveTab('cancelled')}
                    >
                        <div className="stat-number cancelled">{stats.cancelled}</div>
                        <div className="stat-label">Đã hủy/Từ chối</div>
                        <div className="stat-description">Yêu cầu đã hủy hoặc từ chối</div>
                    </div>
                </div>

                {/* Tab Navigation */}
                <div className="tab-navigation">
                    <button 
                        className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
                        onClick={() => setActiveTab('pending')}
                    >
                        ⏳ Chờ duyệt ({stats.pending})
                    </button>
                    <button 
                        className={`tab-btn ${activeTab === 'confirmed' ? 'active' : ''}`}
                        onClick={() => setActiveTab('confirmed')}
                    >
                        ✅ Đã duyệt ({stats.confirmed})
                    </button>
                    <button 
                        className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`}
                        onClick={() => setActiveTab('completed')}
                    >
                        🎓 Hoàn thành ({stats.completed})
                    </button>
                    <button 
                        className={`tab-btn ${activeTab === 'cancelled' ? 'active' : ''}`}
                        onClick={() => setActiveTab('cancelled')}
                    >
                        ❌ Đã hủy ({stats.cancelled})
                    </button>
                </div>

                {/* Booking Requests List */}
                <div className="booking-requests">
                    <h2 className="section-title">
                        {activeTab === 'pending' && '⏳ Yêu cầu chờ duyệt'}
                        {activeTab === 'confirmed' && '✅ Yêu cầu đã duyệt'}
                        {activeTab === 'completed' && '🎓 Khóa học hoàn thành'}
                        {activeTab === 'cancelled' && '❌ Yêu cầu đã hủy/từ chối'}
                    </h2>
                    
                    {loading ? (
                        <div className="loading-state">
                            <p>⏳ Đang tải dữ liệu...</p>
                        </div>
                    ) : (
                        <div className="requests-list">
                            {getCurrentList().map(booking => (
                                <div key={booking._id} className="request-card">
                                    {/* Status badge */}
                                    <span className={`status-badge corner-badge status-${booking.status}`}>
                                        {booking.status === 'pending' ? '⏳ Chờ duyệt' : 
                                         booking.status === 'confirmed' ? '✅ Đã duyệt' : 
                                         booking.status === 'rejected' ? '❌ Từ chối' :
                                         booking.status === 'cancelled' ? '❌ Đã hủy' : 
                                         booking.status === 'completed' ? '🎓 Hoàn thành' : booking.status}
                                    </span>
                                    
                                    <div className="request-content">
                                        <div className="request-left">
                                            <div className="student-avatar">
                                                <span>👤</span>
                                            </div>
                                            <div className="request-info">
                                                <h3 className="student-name">
                                                    {booking.student?.profile?.firstName || ''} {booking.student?.profile?.lastName || 'Học viên'}
                                                </h3>
                                                <p className="student-email">{booking.student?.email}</p>
                                                <p className="course-title">📚 {booking.course?.title || 'Khóa học'}</p>
                                                <p className="course-subject">📖 Môn: {booking.course?.subject || 'Chưa xác định'}</p>
                                            </div>
                                        </div>
                                        
                                        <div className="request-right">
                                            <div className="request-datetime">
                                                <div className="request-date">
                                                    📅 {formatDate(booking.schedule?.startDate || booking.createdAt)}
                                                </div>
                                                <div className="request-time">
                                                    ⏰ {booking.course?.schedule ? 
                                                        `${booking.course.schedule.startTime} - ${booking.course.schedule.endTime}` : 
                                                        'Chưa xác định'}
                                                </div>
                                                <div className="request-sessions">
                                                    🔢 {typeof booking.sessions === 'object' ? booking.sessions?.total : (booking.sessions || booking.course?.sessions || 1)} buổi
                                                </div>
                                            </div>
                                            
                                            {activeTab === 'pending' && (
                                                <div className="request-actions">
                                                    <button
                                                        className="approve-btn"
                                                        onClick={() => handleApproveBooking(booking._id)}
                                                        disabled={processingId === booking._id}
                                                    >
                                                        {processingId === booking._id ? '⏳' : '✅'} Chấp nhận
                                                    </button>
                                                    <button
                                                        className="reject-btn"
                                                        onClick={() => handleRejectBooking(booking._id)}
                                                        disabled={processingId === booking._id}
                                                    >
                                                        {processingId === booking._id ? '⏳' : '❌'} Từ chối
                                                    </button>
                                                </div>
                                            )}

                                            {booking.notes?.student && (
                                                <div className="request-notes">
                                                    <p>📝 Ghi chú: {booking.notes.student}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            
                            {getCurrentList().length === 0 && (
                                <div className="no-requests">
                                    <p>
                                        {activeTab === 'pending' && '📭 Không có yêu cầu nào đang chờ duyệt'}
                                        {activeTab === 'confirmed' && '📭 Không có yêu cầu nào đã được duyệt'}
                                        {activeTab === 'completed' && '📭 Chưa có khóa học nào hoàn thành'}
                                        {activeTab === 'cancelled' && '📭 Không có yêu cầu nào bị hủy/từ chối'}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default TutorDashboard;
