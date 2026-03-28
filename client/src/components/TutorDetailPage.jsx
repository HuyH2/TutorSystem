import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './../styles/TutorDetailPage.css';
const hcmutLogo = '/hcmut_logo.png';
import SearchBar from './SearchBar';

const TutorDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const [tutor, setTutor] = useState(null);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const fetchTutorDetail = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                
                // Fetch tutor info
                const tutorResponse = await fetch(`http://localhost:5000/api/tutors/${id}`, {
                    headers: token ? { 'Authorization': `Bearer ${token}` } : {}
                });
                
                if (tutorResponse.ok) {
                    const tutorData = await tutorResponse.json();
                    setTutor(tutorData.data || tutorData);
                }

                // Fetch tutor's courses
                const coursesResponse = await fetch(`http://localhost:5000/api/courses?tutorId=${id}`);
                if (coursesResponse.ok) {
                    const coursesData = await coursesResponse.json();
                    setCourses(coursesData.courses || coursesData.data || []);
                }
            } catch (error) {
                console.error('Error fetching tutor details:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchTutorDetail();
    }, [id]);

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    if (loading) {
        return (
            <div className="tutor-detail-page">
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p>Đang tải thông tin gia sư...</p>
                </div>
            </div>
        );
    }

    if (!tutor) {
        return (
            <div className="tutor-detail-page">
                <div className="error-container">
                    <h2>❌ Không tìm thấy gia sư</h2>
                    <button onClick={() => navigate('/dashboard')}>Quay lại Dashboard</button>
                </div>
            </div>
        );
    }

    return (
        <div className="tutor-detail-page">
            {/* Navbar */}
            <nav className="navbar">
                <div className="navbar-left">
                    <img src={hcmutLogo} alt="HCMUT Logo" className="navbar-logo" />
                    <div className="navbar-title">
                        <div className="university-name">ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH</div>
                        <div className="school-name">TRƯỜNG ĐẠI HỌC BÁCH KHOA</div>
                    </div>
                </div>

                <div className="navbar-center">
                    <SearchBar />
                </div>

                <div className="navbar-right">
                    <div className="datetime-display">
                        <div className="time">{currentTime.toLocaleTimeString('vi-VN')}</div>
                        <div className="date">{currentTime.toLocaleDateString('vi-VN')}</div>
                    </div>
                </div>
            </nav>

            {/* Sidebar */}
            <aside className={`sidebar ${isMenuExpanded ? 'expanded' : ''}`}>
                <button className="toggle-btn" onClick={() => setIsMenuExpanded(!isMenuExpanded)}>
                    {isMenuExpanded ? '◀' : '▶'}
                </button>
                
                <div className="menu">
                    <button onClick={() => navigate('/dashboard')} className="menu-item">
                        <span className="icon">🏠</span>
                        {isMenuExpanded && <span className="label">Dashboard</span>}
                    </button>
                    <button onClick={() => navigate('/schedule')} className="menu-item">
                        <span className="icon">📅</span>
                        {isMenuExpanded && <span className="label">Lịch học</span>}
                    </button>
                    <button onClick={() => navigate('/courses')} className="menu-item">
                        <span className="icon">📚</span>
                        {isMenuExpanded && <span className="label">Khóa học</span>}
                    </button>
                    <button onClick={() => navigate('/settings')} className="menu-item">
                        <span className="icon">⚙️</span>
                        {isMenuExpanded && <span className="label">Cài đặt</span>}
                    </button>
                    <button onClick={handleLogout} className="menu-item logout">
                        <span className="icon">🚪</span>
                        {isMenuExpanded && <span className="label">Đăng xuất</span>}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                {/* Tutor Header */}
                <div className="tutor-header">
                    <div className="tutor-avatar">
                        <div className="avatar-placeholder">
                            {tutor.profile?.firstName?.[0]}{tutor.profile?.lastName?.[0]}
                        </div>
                    </div>
                    <div className="tutor-info">
                        <h1 className="tutor-name">
                            {tutor.profile?.displayName || `${tutor.profile?.firstName} ${tutor.profile?.lastName}`}
                        </h1>
                        <div className="tutor-meta">
                            <span className="tutor-role">👨‍🏫 Gia sư</span>
                            <span className="tutor-rating">⭐ {tutor.tutorProfile?.rating?.toFixed(1) || '5.0'}</span>
                            <span className="tutor-experience">📚 {tutor.tutorProfile?.experience || 0} năm kinh nghiệm</span>
                        </div>
                    </div>
                </div>

                {/* Tutor Details */}
                <div className="tutor-details">
                    <div className="detail-section">
                        <h2>📖 Giới thiệu</h2>
                        <p className="tutor-bio">{tutor.profile?.bio || 'Chưa có thông tin'}</p>
                    </div>

                    <div className="detail-section">
                        <h2>🎓 Chuyên môn</h2>
                        <div className="subjects-list">
                            {tutor.tutorProfile?.subjects?.map((subject, index) => (
                                <span key={index} className="subject-tag">{subject}</span>
                            )) || <p>Chưa có thông tin</p>}
                        </div>
                    </div>

                    <div className="detail-section">
                        <h2>💰 Học phí</h2>
                        <p className="hourly-rate">
                            {tutor.tutorProfile?.hourlyRate?.toLocaleString() || '0'}đ / giờ
                        </p>
                    </div>

                    {tutor.tutorProfile?.education && (
                        <div className="detail-section">
                            <h2>🎓 Học vấn</h2>
                            <p>{tutor.tutorProfile.education}</p>
                        </div>
                    )}

                    {tutor.profile?.phone && (
                        <div className="detail-section">
                            <h2>📞 Liên hệ</h2>
                            <p>Email: {tutor.email}</p>
                            <p>Điện thoại: {tutor.profile.phone}</p>
                        </div>
                    )}
                </div>

                {/* Tutor's Courses */}
                <div className="tutor-courses-section">
                    <h2>📚 Các khóa học ({courses.length})</h2>
                    {courses.length === 0 ? (
                        <p className="no-courses">Gia sư chưa có khóa học nào</p>
                    ) : (
                        <div className="courses-grid">
                            {courses.map(course => (
                                <div key={course._id} className="course-card" onClick={() => navigate(`/course/${course._id}`)}>
                                    <div className="course-header">
                                        <h3>{course.title}</h3>
                                        <span className="course-level">{course.level}</span>
                                    </div>
                                    <p className="course-subject">{course.subject}</p>
                                    <p className="course-description">{course.description}</p>
                                    <div className="course-footer">
                                        <span className="course-duration">⏱️ {course.duration} phút</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default TutorDetailPage;
