import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import './../styles/DashboardPage.css';
// Use logo from public directory
const hcmutLogo = '/hcmut_logo.png';
import SearchBar from './SearchBar';
import { useLanguage } from '../contexts/LanguageContext';

// Helper functions
const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
};

const DashboardPage = () => {
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [upcomingSessions, setUpcomingSessions] = useState([]);
    const [cancellingId, setCancellingId] = useState(null);
    const [stats, setStats] = useState({
        pendingCourses: 0,
        confirmedCourses: 0,
        totalTutors: 0,
        totalSessions: 0
    });
    
    // Cập nhật đồng hồ mỗi giây
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Fetch dashboard data function - tách ra để có thể gọi lại
    const fetchDashboardData = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            console.log('No token found, user needs to login');
            setUpcomingSessions([]);
            return;
        }

        try {
            // Fetch all bookings (pending + confirmed)
            const response = await fetch('http://localhost:5000/api/bookings/my-bookings', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success && data.bookings?.length > 0) {
                    // Tính toán stats từ bookings
                    const pendingCount = data.bookings.filter(b => b.status === 'pending').length;
                    const confirmedCount = data.bookings.filter(b => b.status === 'confirmed').length;
                    const uniqueTutors = new Set(data.bookings.map(b => b.tutor?._id)).size;
                    const totalSessionsCount = data.bookings
                        .filter(b => b.status !== 'cancelled')
                        .reduce((sum, b) => {
                            // Lấy số sessions từ booking hoặc course
                            const sessionNum = typeof b.sessions === 'number' ? b.sessions : 
                                               (b.course?.sessions || 1);
                            return sum + sessionNum;
                        }, 0);
                    
                    setStats({
                        pendingCourses: pendingCount,
                        confirmedCourses: confirmedCount,
                        totalTutors: uniqueTutors,
                        totalSessions: totalSessionsCount
                    });

                    const sessions = data.bookings
                        .filter(booking => booking.status !== 'cancelled') // Lọc bỏ khóa đã hủy
                        .map(booking => ({
                            id: booking._id,
                            courseId: booking.course?._id,
                            subject: booking.course?.title || 'Khóa học',
                            tutor: `${booking.tutor?.profile?.firstName || ''} ${booking.tutor?.profile?.lastName || 'Gia sư'}`.trim(),
                            time: booking.course?.schedule ? 
                                `${booking.course.schedule.startTime} - ${booking.course.schedule.endTime}` : 
                                'Chưa xác định',
                            date: formatDate(booking.schedule?.startDate || booking.createdAt),
                            status: booking.status, // pending or confirmed
                            paymentStatus: booking.payment?.status,
                            avatar: '/api/placeholder/40/40'
                        }));
                    setUpcomingSessions(sessions);
                } else {
                    setUpcomingSessions([]);
                    setStats({
                        pendingCourses: 0,
                        confirmedCourses: 0,
                        totalTutors: 0,
                        totalSessions: 0
                    });
                }
            } else {
                console.error('Failed to fetch bookings');
                setUpcomingSessions([]);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
            setUpcomingSessions([]);
        }
    }, []);

    // Fetch data on mount and when language changes
    useEffect(() => {
        fetchDashboardData();
    }, [language, fetchDashboardData]);

    // Listen for booking events to refresh data
    useEffect(() => {
        const handleBookingChange = () => {
            console.log('📢 Booking changed, refreshing dashboard...');
            fetchDashboardData();
        };

        // Listen for storage events (cross-tab communication)
        const handleStorageChange = (e) => {
            if (e.key === 'bookingStatusChanged') {
                console.log('📢 Booking status changed from another tab, refreshing...');
                fetchDashboardData();
            }
        };

        window.addEventListener('bookingCreated', handleBookingChange);
        window.addEventListener('bookingCancelled', handleBookingChange);
        window.addEventListener('bookingStatusChanged', handleBookingChange);
        window.addEventListener('storage', handleStorageChange);

        return () => {
            window.removeEventListener('bookingCreated', handleBookingChange);
            window.removeEventListener('bookingCancelled', handleBookingChange);
            window.removeEventListener('bookingStatusChanged', handleBookingChange);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [fetchDashboardData]);

    // Handle cancel booking
    const handleCancelBooking = async (bookingId, courseTitle) => {
        if (!window.confirm(`Bạn có chắc muốn hủy đăng ký khóa học "${courseTitle}"?`)) {
            return;
        }

        setCancellingId(bookingId);
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`http://localhost:5000/api/bookings/${bookingId}/cancel`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    reason: 'Hủy đăng ký từ dashboard'
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                alert('Hủy đăng ký thành công!');
                // Refresh toàn bộ dữ liệu dashboard
                fetchDashboardData();
            } else {
                alert(data.message || 'Không thể hủy đăng ký. Vui lòng thử lại.');
            }
        } catch (error) {
            console.error('Error cancelling booking:', error);
            alert('Đã xảy ra lỗi khi hủy đăng ký.');
        } finally {
            setCancellingId(null);
        }
    };

    return (
        <div className="dashboard-page">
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
                    <span className="menu-text">{t('home')}</span>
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
            </div>

            {/* Main Content */}
            <main className="main-content">
                <div className="welcome-section">
                    <h1 className="welcome-title">{t('welcome')}</h1>
                    {/*<p className="welcome-subtitle">Đây là tổng quan về hoạt động học tập của bạn</p>*/}
                </div>

                {/* Stats Boxes */}
                <div className="stats-container">
                    <div className="stat-box">
                        <div className="stat-number">{stats.pendingCourses}</div>
                        <div className="stat-label">Chờ duyệt</div>
                        <div className="stat-description">Khóa học đang chờ xác nhận</div>
                    </div>
                    <div className="stat-box">
                        <div className="stat-number">{stats.confirmedCourses}</div>
                        <div className="stat-label">Đã duyệt</div>
                        <div className="stat-description">Khóa học đã được xác nhận</div>
                    </div>
                    <div className="stat-box">
                        <div className="stat-number">{stats.totalTutors}</div>
                        <div className="stat-label">Gia sư</div>
                        <div className="stat-description">Số gia sư đã kết nối</div>
                    </div>
                    <div className="stat-box">
                        <div className="stat-number">{stats.totalSessions}</div>
                        <div className="stat-label">Tổng buổi học</div>
                        <div className="stat-description">Số buổi học đã đăng ký</div>
                    </div>
                </div>

                {/* Upcoming Sessions */}
                <div className="upcoming-sessions">
                    <h2 className="section-title">{t('upcomingSessions')}</h2>
                    <p className="section-subtitle">
                        {upcomingSessions.length > 0 
                            ? `Xem ${upcomingSessions.length} khóa học đã đăng ký của bạn`
                            : 'Bạn chưa có khóa học nào'}
                    </p>
                    
                    <div className="sessions-list">
                        {upcomingSessions.map(session => (
                            <div 
                                key={session.id} 
                                className="session-card"
                            >
                                {/* Status badge ở góc trên bên phải */}
                                <span className={`status-badge corner-badge status-${session.status}`}>
                                    {session.status === 'pending' ? '⏳ Chờ duyệt' : 
                                     session.status === 'confirmed' ? '✅ Đã duyệt' : 
                                     session.status === 'cancelled' ? '❌ Đã hủy' : session.status}
                                </span>
                                
                                <div 
                                    className="session-left"
                                    onClick={() => navigate(`/course/${session.courseId}`)}
                                    style={{ cursor: 'pointer', flex: 1 }}
                                >
                                    <div className="tutor-avatar">
                                        <img src={session.avatar} alt={session.tutor} />
                                    </div>
                                    <div className="session-info">
                                        <h3 className="session-subject">{session.subject}</h3>
                                        <p className="session-tutor">Tutor: {session.tutor}</p>
                                    </div>
                                </div>
                                <div className="session-right">
                                    <div className="session-datetime">
                                        <div className="session-date">{session.date}</div>
                                        <div className="session-time">{session.time}</div>
                                    </div>
                                    <div className="session-actions">
                                        {session.status === 'pending' && (
                                            <button
                                                className="cancel-booking-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleCancelBooking(session.id, session.subject);
                                                }}
                                                disabled={cancellingId === session.id}
                                            >
                                                {cancellingId === session.id ? '⏳ Đang hủy...' : '🗑️ Hủy đăng ký'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                        {upcomingSessions.length === 0 && (
                            <div className="no-sessions">
                                <p>📚 Bạn chưa đăng ký khóa học nào</p>
                                <p className="hint">Hãy tìm kiếm và đăng ký khóa học phù hợp!</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default DashboardPage;
