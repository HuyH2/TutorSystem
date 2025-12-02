import React, { useState, useEffect } from 'react';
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
    
    // Cập nhật đồng hồ mỗi giây
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Fetch dashboard data from API  
    useEffect(() => {
        const fetchDashboardData = async () => {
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
                        const sessions = data.bookings.map(booking => ({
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
                    }
                } else {
                    console.error('Failed to fetch bookings');
                    setUpcomingSessions([]);
                }
            } catch (error) {
                console.error('Error fetching dashboard data:', error);
                setUpcomingSessions([]);
            }
        };

        fetchDashboardData();
    }, [language]);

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
                        <div className="stat-number">8</div>
                        <div className="stat-label">{t('sessionsThisWeek')}</div>
                        <div className="stat-description">{t('scheduledSessions')}</div>
                    </div>
                    <div className="stat-box">
                        <div className="stat-number">12</div>
                        <div className="stat-label">{t('connectedTutors')}</div>
                        <div className="stat-description">{t('differentTutors')}</div>
                    </div>
                    <div className="stat-box">
                        <div className="stat-number">45</div>
                        <div className="stat-label">{t('completedSessions')}</div>
                        <div className="stat-description">{t('sessionsCompleted')}</div>
                    </div>
                    <div className="stat-box">
                        <div className="stat-number">90</div>
                        <div className="stat-label">{t('studyHours')}</div>
                        <div className="stat-description">{t('totalTime')}</div>
                    </div>
                </div>

                {/* Upcoming Sessions */}
                <div className="upcoming-sessions">
                    <h2 className="section-title">{t('upcomingSessions')}</h2>
                    <p className="section-subtitle">{t('viewUpcoming')}</p>
                    
                    <div className="sessions-list">
                        {upcomingSessions.map(session => (
                            <div 
                                key={session.id} 
                                className="session-card"
                                onClick={() => navigate(`/course/${session.courseId}`)}
                                style={{ cursor: 'pointer' }}
                            >
                                <div className="session-left">
                                    <div className="tutor-avatar">
                                        <img src={session.avatar} alt={session.tutor} />
                                    </div>
                                    <div className="session-info">
                                        <h3 className="session-subject">{session.subject}</h3>
                                        <p className="session-tutor">Tutor: {session.tutor}</p>
                                    </div>
                                </div>
                                <div className="session-right">
                                    <div className="session-time">{session.time}</div>
                                    <div className="session-date">{session.date}</div>
                                    <span className={`status-badge status-${session.status}`}>
                                        {session.status === 'pending' ? '⏳ Chờ duyệt' : 
                                         session.status === 'confirmed' ? '✅ Đã duyệt' : 
                                         session.status === 'cancelled' ? '❌ Đã hủy' : session.status}
                                    </span>
                                    {session.paymentStatus === 'pending' && (
                                        <span className="payment-badge payment-pending">
                                            💳 Chưa thanh toán
                                        </span>
                                    )}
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
