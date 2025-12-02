import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './../styles/CoursesPage.css';
// Use logo from public directory
const hcmutLogo = '/hcmut_logo.png';
import SearchBar from './SearchBar';
import { useLanguage } from '../contexts/LanguageContext';

const CoursesPage = () => {
    const navigate = useNavigate();
    const { t } = useLanguage();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const [myBookings, setMyBookings] = useState([]);
    const [loading, setLoading] = useState(false);

    // Cập nhật đồng hồ
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Fetch khóa học đã đăng ký (chỉ hiển thị những khóa đã được duyệt)
    const fetchMyBookings = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                navigate('/login');
                return;
            }

            setLoading(true);
            const response = await fetch('http://localhost:5000/api/bookings/my-bookings', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();
            if (data.success) {
                // Chỉ hiển thị các khóa học đã được xác nhận (confirmed)
                const confirmedBookings = data.bookings.filter(booking => booking.status === 'confirmed');
                setMyBookings(confirmedBookings);
            }
        } catch (error) {
            console.error('Error fetching my bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    // Load bookings khi component mount
    useEffect(() => {
        fetchMyBookings();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const getStatusColor = (status) => {
        switch (status) {
            case 'confirmed': return '#28a745';
            case 'pending': return '#ffc107';
            case 'cancelled': return '#dc3545';
            case 'completed': return '#6c757d';
            default: return '#007bff';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'confirmed': return 'Đã xác nhận';
            case 'pending': return 'Chờ xác nhận';
            case 'cancelled': return 'Đã hủy';
            case 'completed': return 'Hoàn thành';
            default: return status;
        }
    };

    const cancelBooking = async (bookingId) => {
        if (!confirm('Bạn có chắc muốn hủy đăng ký khóa học này?')) return;

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`http://localhost:5000/api/bookings/${bookingId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status: 'cancelled' })
            });

            const data = await response.json();
            if (data.success) {
                alert('Hủy đăng ký thành công!');
                fetchMyBookings();
            } else {
                alert('Lỗi: ' + data.message);
            }
        } catch {
            alert('Có lỗi xảy ra khi hủy đăng ký');
        }
    };

    return (
        <div className="courses-page">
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
                <div className="menu-item" onClick={() => navigate('/dashboard')}>
                    <span className="menu-icon">🏠</span>
                    <span className="menu-text">{t('home')}</span>
                </div>
                <div className="menu-item active">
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
                <div className="courses-header">
                    <h1 className="courses-title">📚 Khóa học của tôi</h1>
                    <p className="courses-subtitle">Quản lý và theo dõi các khóa học bạn đã đăng ký</p>
                </div>

                <div className="my-courses-section">
                    {loading ? (
                        <div className="loading-container">
                            <div className="loading-spinner"></div>
                            <p>Đang tải khóa học của bạn...</p>
                        </div>
                    ) : myBookings.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-icon">📖</div>
                            <h3>Chưa có khóa học nào được xác nhận</h3>
                            <p>Bạn chưa có khóa học nào được duyệt. Kiểm tra trang Dashboard để xem các khóa học đang chờ xét duyệt!</p>
                            <div className="search-suggestion">
                                <p>💡 <strong>Hướng dẫn:</strong> Tìm kiếm khóa học → Đăng ký → Chờ duyệt (xem ở Dashboard) → Sau khi được duyệt sẽ hiển thị ở đây.</p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="results-info">
                                <p>✅ Bạn có <strong>{myBookings.length}</strong> khóa học đã được xác nhận</p>
                            </div>
                            
                            <div className="my-courses-grid">
                                {myBookings.map(booking => (
                                    <div 
                                        key={booking._id} 
                                        className="my-course-card"
                                    >
                                        <div className="booking-status" style={{ backgroundColor: getStatusColor(booking.status) }}>
                                            {getStatusText(booking.status)}
                                        </div>
                                        
                                        <div className="course-content">
                                            <h3 className="course-title">{booking.course?.title || 'Unknown Course'}</h3>
                                            <p className="course-subject">{booking.course?.subject || 'Unknown Subject'} - {booking.course?.level || 'Unknown Level'}</p>
                                            
                                            <div className="course-tutor">
                                                <span className="tutor-label">👨‍🏫 Gia sư:</span>
                                                <span className="tutor-name">{booking.course?.tutor?.profile?.displayName || 'Unknown Tutor'}</span>
                                            </div>

                                            <div className="booking-details">
                                                <div className="detail-item">
                                                    <span className="label">📅 Ngày bắt đầu:</span>
                                                    <span className="value">
                                                        {new Date(booking.startDate).toLocaleDateString('vi-VN')}
                                                    </span>
                                                </div>
                                                <div className="detail-item">
                                                    <span className="label">💰 Giá:</span>
                                                    <span className="value">{(booking.course?.price || 0).toLocaleString()}đ</span>
                                                </div>
                                                <div className="detail-item">
                                                    <span className="label">⏱️ Thời lượng:</span>
                                                    <span className="value">{booking.course?.duration || 0} phút</span>
                                                </div>
                                            </div>

                                            <div className="course-actions">
                                                <button 
                                                    className="view-details-btn"
                                                    onClick={() => {
                                                        console.log('Navigating to course:', booking.course?._id);
                                                        if (booking.course?._id) {
                                                            navigate(`/course/${booking.course._id}`);
                                                        } else {
                                                            console.error('Course ID is missing!', booking);
                                                            alert('Không thể xem chi tiết: Thiếu thông tin khóa học');
                                                        }
                                                    }}
                                                >
                                                    Xem chi tiết
                                                </button>
                                                
                                                {['confirmed', 'pending'].includes(booking.status) && (
                                                    <button 
                                                        className="cancel-btn"
                                                        onClick={() => cancelBooking(booking._id)}
                                                    >
                                                        Hủy đăng ký
                                                    </button>
                                                )}

                                                <button 
                                                    className="contact-tutor-btn"
                                                    onClick={() => navigate(`/tutor/${booking.course?.tutor?._id}`)}
                                                >
                                                    Liên hệ gia sư
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
};

export default CoursesPage;
