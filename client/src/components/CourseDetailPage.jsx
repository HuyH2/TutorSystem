import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './../styles/CourseDetailPage.css';
// Use logo from public directory
const hcmutLogo = '/hcmut_logo.png';
import SearchBar from './SearchBar';
import { useLanguage } from '../contexts/LanguageContext';

const CourseDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t, language } = useLanguage();
    const [currentTime, setCurrentTime] = useState(new Date());
    const [isMenuExpanded, setIsMenuExpanded] = useState(false);
    const [course, setCourse] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [isEnrolling, setIsEnrolling] = useState(false);

    // Hàm đăng ký khóa học
    const handleEnroll = async () => {
        const token = localStorage.getItem('token');
        
        if (!token) {
            alert('Vui lòng đăng nhập để đăng ký khóa học!');
            navigate('/login');
            return;
        }

        if (!id) {
            alert('Không tìm thấy thông tin khóa học!');
            return;
        }

        setIsEnrolling(true);

        try {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() + 7);
            
            const bookingData = {
                courseId: id,
                startDate: startDate.toISOString(),
                sessions: 1,
                notes: 'Đăng ký từ trang chi tiết khóa học',
                preferredPlatform: 'zoom'
            };
            
            console.log('📝 Đang gửi yêu cầu đăng ký...', bookingData);
            
            const response = await fetch('http://localhost:5000/api/bookings', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(bookingData)
            });

            const data = await response.json();
            
            if (response.ok && data.success) {
                alert('✅ Đăng ký khóa học thành công!\n\n' +
                      'Yêu cầu của bạn đang chờ duyệt.\n' +
                      'Vui lòng kiểm tra Dashboard để theo dõi trạng thái.');
                navigate('/dashboard');
            } else {
                console.error('Booking failed:', data);
                let errorMessage = 'Không thể đăng ký khóa học';
                
                if (data.message) {
                    errorMessage = data.message;
                } else if (data.errors && data.errors.length > 0) {
                    errorMessage = data.errors[0].msg || data.errors[0].message || errorMessage;
                }
                
                alert('❌ Lỗi: ' + errorMessage);
            }
        } catch (error) {
            console.error('Booking error:', error);
            alert('❌ Có lỗi xảy ra khi đăng ký khóa học. Vui lòng thử lại.');
        } finally {
            setIsEnrolling(false);
        }
    };

    // Cập nhật đồng hồ
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // Load course
    useEffect(() => {
        const fetchCourseDetail = async () => {
            try {
                console.log('🔍 Fetching course with ID:', id);
                const response = await fetch(`http://localhost:5000/api/courses/${id}`);
                console.log('📡 Response status:', response.status);
                
                if (response.ok) {
                    const data = await response.json();
                    console.log('📊 Course data received:', data);
                    
                    // Handle both {success: true, course: {...}} and {data: {course: {...}}}
                    const courseData = data.course || data.data?.course || data;
                    
                    if (courseData && courseData._id) {
                        setCourse(courseData);
                        console.log('✅ Course set successfully:', courseData);
                    } else {
                        console.log('⚠️ API response missing course, using sample data');
                        setSampleCourseData();
                    }
                } else {
                    console.log('❌ API response not OK, using sample data');
                    setSampleCourseData();
                }
            } catch (error) {
                console.error('❌ Error fetching course:', error);
                setSampleCourseData();
            }
        };

        const setSampleCourseData = () => {
            const sampleCourse = {
                _id: id,
                title: 'Python Programming Bootcamp',
                title_en: 'Python Programming Bootcamp',
                description: 'Learn Python programming from basics to advanced concepts.',
                tutor: {
                    _id: 'sample-tutor',
                    profile: {
                        firstName: 'Example',
                        lastName: 'Tutor'
                    }
                },
                duration: 120,
                level: 'Beginner',
                subject: 'Programming',
                thumbnail: '/api/placeholder/300/200',
                studentCount: 0,
                rating: { average: 5.0, count: 0 },
                reviewCount: 0,
                language: 'Vietnamese',
                maxStudents: 10,
                isActive: true
            };
            setCourse(sampleCourse);
        };

        if (id) {
            fetchCourseDetail();
        } else {
            navigate('/courses');
        }
    }, [id, navigate]);

    if (!course) {
        return (
            <div className="course-detail-page" style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                minHeight: '100vh',
                fontSize: '24px',
                color: 'white'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '48px', marginBottom: '20px' }}>⏳</div>
                    <div>Đang tải thông tin khóa học...</div>
                </div>
            </div>
        );
    }

    console.log('🎨 Rendering course:', course);

    return (
        <div className="course-detail-page">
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
                {/* Course Hero */}
                <div className="course-hero">
                    <div className="hero-content">
                        <span className="course-badge">{course.level}</span>
                        <h1 className="course-hero-title">{language === 'en' ? course.title_en : course.title}</h1>
                        <p className="course-hero-description">{language === 'en' ? course.description_en : course.description}</p>
                        
                        <div className="hero-stats">
                            <span className="hero-stat">
                                ⭐ {typeof course.rating === 'object' ? (course.rating?.average || 0) : (course.rating || 0)} ({course.reviewCount || course.rating?.count || 0} reviews)
                            </span>
                            <span className="hero-stat">
                                👥 {(course.studentCount || 0).toLocaleString()} students
                            </span>
                        </div>

                        <div className="course-meta">
                            <span>Created by <strong>{course.tutor?.profile?.firstName || 'Unknown'} {course.tutor?.profile?.lastName || ''}</strong></span>
                            <span>🌐 {course.language || 'Vietnamese'}</span>
                        </div>
                    </div>

                    <div className="hero-sidebar">
                        <div className="hero-info-box">
                            <div className="course-info-item">
                                <span className="info-icon">📄</span>
                                <div>
                                    <strong>{course.lessonCount} {t('lessons')}</strong>
                                    <p>{t('detailedContent')}</p>
                                </div>
                            </div>
                            <div className="course-info-item">
                                <span className="info-icon">⏱️</span>
                                <div>
                                    <strong>{course.duration}</strong>
                                    <p>{t('onDemandVideo')}</p>
                                </div>
                            </div>
                            <div className="course-info-item">
                                <span className="info-icon">📊</span>
                                <div>
                                    <strong>{t('lifetimeAccess')}</strong>
                                    <p>{t('learnAnywhere')}</p>
                                </div>
                            </div>
                            <button 
                                className="enroll-btn"
                                onClick={handleEnroll}
                                disabled={isEnrolling}
                            >
                                {isEnrolling ? '⏳ Đang xử lý...' : t('enrollNow')}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Instructor Info - Moved before tabs */}
                <div className="instructor-section">
                    <div className="instructor-container">
                        <h3 className="section-title">{t('instructor')}</h3>
                        <div className="instructor-card">
                            <div className="instructor-avatar">
                                <div className="avatar-placeholder" style={{ background: '#1976D2' }}>
                                    {(course.tutor?.profile?.firstName || 'T').charAt(0)}
                                </div>
                            </div>
                            <div>
                                <h4>{course.tutor?.profile?.firstName || 'Unknown'} {course.tutor?.profile?.lastName || ''}</h4>
                                <p className="instructor-role">Gia sư</p>
                                <p className="instructor-desc">{course.tutor?.profile?.bio || 'Chưa có thông tin'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs Navigation */}
                <div className="course-tabs-container">
                    <div className="course-tabs">
                        <button 
                            className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
                            onClick={() => setActiveTab('overview')}
                        >
                            {t('overview')}
                        </button>
                        <button 
                            className={`tab ${activeTab === 'curriculum' ? 'active' : ''}`}
                            onClick={() => setActiveTab('curriculum')}
                        >
                            {t('curriculum')}
                        </button>
                        <button 
                            className={`tab ${activeTab === 'reviews' ? 'active' : ''}`}
                            onClick={() => setActiveTab('reviews')}
                        >
                            {t('reviewsTab')} ({course.reviewCount || course.rating?.count || 0})
                        </button>
                    </div>
                </div>

                {/* Tab Content */}
                <div className="tab-content">
                    {activeTab === 'overview' && (
                        <div className="overview-content">
                            <div className="content-section">
                                <h2 className="section-heading">{t('aboutCourse')}</h2>
                                <p className="section-text">{language === 'en' ? course.description_en : course.description}</p>
                            </div>

                            <div className="content-section">
                                <h2 className="section-heading">{t('whyChoose')}</h2>
                                <p className="section-text">
                                    {language === 'en' ? course.whyChoose_en : course.whyChoose}
                                </p>
                            </div>

                            <div className="content-section">
                                <h2 className="section-heading">{t('whatYouLearn')}</h2>
                                <div className="learn-grid">
                                    {(course.whatYouLearn || []).map((item, index) => (
                                        <div key={index} className="learn-item">
                                            ✓ {item}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="content-section">
                                <h2 className="section-heading">{t('requirements')}</h2>
                                <ul className="requirements-list">
                                    {(course.requirements || []).map((req, index) => (
                                        <li key={index}>{req}</li>
                                    ))}
                                </ul>
                            </div>

                            <div className="content-section">
                                <h2 className="section-heading">{t('courseDetails')}</h2>
                                <div className="details-grid">
                                    <div className="detail-item">
                                        <span className="detail-icon">🌐</span>
                                        <div>
                                            <strong>{t('languageLabel')}</strong> {course.language}
                                        </div>
                                    </div>
                                    <div className="detail-item">
                                        <span className="detail-icon">📊</span>
                                        <div>
                                            <strong>{t('levelLabel')}</strong> {course.level}
                                        </div>
                                    </div>
                                    <div className="detail-item">
                                        <span className="detail-icon">⏱️</span>
                                        <div>
                                            <strong>{t('durationLabel')}</strong> {course.duration}
                                        </div>
                                    </div>
                                    <div className="detail-item">
                                        <span className="detail-icon">📄</span>
                                        <div>
                                            <strong>{t('lessonsLabel')}</strong> {course.lessonCount} {t('lessonsCount')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'curriculum' && (
                        <div className="curriculum-content">
                            <p className="curriculum-info">
                                {(course.curriculum || []).length} chương • {course.lessonCount || 0} bài học • {course.duration || 0} phút tổng thời lượng
                            </p>
                            
                            {(course.curriculum || []).map((section, sectionIndex) => (
                                <div key={sectionIndex} className="curriculum-section">
                                    <div className="section-header">
                                        <h3>
                                            <span className="section-arrow">▼</span>
                                            {section.section}
                                        </h3>
                                        <span className="section-info">{(section.lessons || []).length} bài học</span>
                                    </div>
                                    <div className="lessons-list">
                                        {(section.lessons || []).map((lesson, lessonIndex) => (
                                            <div key={lessonIndex} className="lesson-item">
                                                <span className="lesson-icon">
                                                    {lesson.type === 'video' ? '▶️' : '📝'}
                                                </span>
                                                <span className="lesson-title">{lesson.title}</span>
                                                <span className="lesson-duration">{lesson.duration}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab === 'reviews' && (
                        <div className="reviews-content">
                            <div className="reviews-header">
                                <h2 className="section-heading">Đánh giá ({course.reviewCount || course.rating?.count || 0})</h2>
                                <p>Xem sinh viên nói gì về khóa học này</p>
                            </div>
                            
                            {Array.isArray(course.reviews) && course.reviews.length > 0 ? (
                                course.reviews.map(review => (
                                    <div key={review.id} className="review-card">
                                        <div className="review-header">
                                            <strong>{review.studentName}</strong>
                                            <span className="review-rating">{'⭐'.repeat(review.rating)}</span>
                                        </div>
                                        <p className="review-date">{review.date}</p>
                                        <p className="review-comment">{review.comment}</p>
                                    </div>
                                ))
                            ) : (
                                <p className="no-reviews">Chưa có đánh giá. Hãy là người đầu tiên đánh giá khóa học này!</p>
                            )}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default CourseDetailPage;
