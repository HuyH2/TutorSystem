import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/SearchBar.css';

const SearchBar = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState({ tutors: [], courses: [] });
    const [showDropdown, setShowDropdown] = useState(false);
    const [loading, setLoading] = useState(false);
    const searchRef = useRef(null);
    const navigate = useNavigate();

    // Search function without debounce
    const searchAPI = useCallback(async (query) => {
        if (!query.trim()) {
            console.log('🔍 Empty query, clearing results');
            setSearchResults({ tutors: [], courses: [] });
            setShowDropdown(false);
            setLoading(false);
            return;
        }

        setLoading(true);
        console.log(`🔍 Starting search for: "${query}"`);
        
        try {
            console.log('📡 Making API requests...');
            
            const [tutorsResponse, coursesResponse] = await Promise.all([
                fetch(`http://localhost:5000/api/tutors/search?q=${encodeURIComponent(query)}`),
                fetch(`http://localhost:5000/api/courses/search?q=${encodeURIComponent(query)}`)
            ]);

            console.log('📡 API responses received:', {
                tutorsOk: tutorsResponse.ok,
                tutorsStatus: tutorsResponse.status,
                coursesOk: coursesResponse.ok, 
                coursesStatus: coursesResponse.status
            });

            const tutorsData = tutorsResponse.ok ? await tutorsResponse.json() : { success: false, tutors: [] };
            const coursesData = coursesResponse.ok ? await coursesResponse.json() : { success: false, courses: [] };

            console.log('📊 Raw API data:', { tutorsData, coursesData });
            console.log('📊 Search results count:', { 
                tutors: tutorsData.tutors?.length || 0, 
                courses: coursesData.courses?.length || 0 
            });

            const results = {
                tutors: tutorsData.tutors || [],
                courses: coursesData.courses || []
            };

            console.log('📊 Final results object:', results);
            setSearchResults(results);
            setShowDropdown(true);
            console.log('✅ Search completed, dropdown should show:', true);
        } catch (error) {
            console.error('❌ Search error:', error);
            setSearchResults({ tutors: [], courses: [] });
            setShowDropdown(false);

            // Show user-friendly error message
            if (error.message.includes('fetch')) {
                console.log('🔌 Server connection failed. Make sure backend is running on http://localhost:5000');
            }
        } finally {
            setLoading(false);
        }
    }, []); // Empty deps since we use state setters which are stable

    // Trigger search when searchTerm changes with debounce
    useEffect(() => {
        console.log('🔄 Search term changed to:', searchTerm);
        
        if (!searchTerm.trim()) {
            console.log('🔍 Empty search term, clearing results');
            setSearchResults({ tutors: [], courses: [] });
            setShowDropdown(false);
            return;
        }

        console.log('⏱️ Setting debounce timeout...');
        const timeoutId = setTimeout(() => {
            console.log('⏱️ Debounce completed, calling searchAPI');
            searchAPI(searchTerm);
        }, 300);

        return () => {
            console.log('⏱️ Cleaning up timeout');
            clearTimeout(timeoutId);
        };
    }, [searchTerm, searchAPI]);

    // Handle click outside to close dropdown
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Handle tutor click - navigate to tutor detail page
    const handleTutorClick = (tutorId) => {
        navigate(`/tutor/${tutorId}`);
        setShowDropdown(false);
    };

    // Navigate to course details
    const handleCourseClick = (courseId) => {
        navigate(`/course/${courseId}`);
        setShowDropdown(false);
    };

    // Highlight matching text
    const highlightText = (text, query) => {
        if (!query || !text) return text;
        
        const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        const parts = text.split(regex);
        
        return parts.map((part, index) => 
            regex.test(part) ? 
                <span key={index} className="search-highlight">{part}</span> : part
        );
    };

    const bookCourse = async (courseId, event) => {
        event.stopPropagation(); // Prevent navigation
        const token = localStorage.getItem('token');
        
        if (!token) {
            alert('Vui lòng đăng nhập để đăng ký khóa học');
            return;
        }

        try {
            const startDate = new Date();
            startDate.setDate(startDate.getDate() + 7);
            
            const bookingData = {
                courseId: courseId,
                startDate: startDate.toISOString(),
                sessions: 1,
                notes: 'Đăng ký từ tìm kiếm',
                preferredPlatform: 'zoom'
            };
            
            console.log('📝 Đang gửi yêu cầu đăng ký...');
            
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
                setShowDropdown(false);
                
                // Dispatch event để Dashboard biết cần refresh
                window.dispatchEvent(new CustomEvent('bookingCreated'));
                
                // Redirect to dashboard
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
        }
    };

    const handleInputChange = (e) => {
        const value = e.target.value;
        console.log('🎯 Input changed to:', value);
        setSearchTerm(value);
    };

    return (
        <div className="search-bar-container" ref={searchRef}>
            <input 
                type="text" 
                placeholder="Tìm kiếm gia sư, môn học..." 
                className="search-box"
                value={searchTerm}
                onChange={handleInputChange}
            />
            
            {showDropdown && (
                <div className="search-dropdown">
                    {loading && (
                        <div className="dropdown-loading">
                            🔍 Đang tìm kiếm...
                        </div>
                    )}
                    
                    {!loading && searchTerm.trim() && searchResults.tutors.length === 0 && searchResults.courses.length === 0 && (
                        <div className="no-results">
                            <div className="no-results-icon">🔍</div>
                            <div className="no-results-text">Không tìm thấy kết quả cho "{searchTerm}"</div>
                            <div className="no-results-suggestion">Hãy thử tìm kiếm với từ khóa khác</div>
                        </div>
                    )}

                    {/* Tutors Section */}
                    {searchResults.tutors.length > 0 && (
                        <div className="search-section">
                            <div className="section-header">
                                <span className="section-icon">👨‍🏫</span>
                                <span className="section-title">Gia sư ({searchResults.tutors.length})</span>
                            </div>
                            {searchResults.tutors.map(tutor => (
                                <div 
                                    key={tutor._id} 
                                    className="search-result-item tutor-item"
                                    onClick={() => handleTutorClick(tutor._id)}
                                >
                                    <div className="result-content">
                                        <div className="result-title">
                                            {highlightText(tutor.profile?.firstName || tutor.email, searchTerm)}
                                        </div>
                                        <p className="result-description">
                                            {tutor.tutorProfile?.subjects?.map((subject, index) => (
                                                <span key={index} className="subject-tag">
                                                    {highlightText(subject, searchTerm)}
                                                    {index < tutor.tutorProfile.subjects.length - 1 ? ', ' : ''}
                                                </span>
                                            )) || 'No subjects'}
                                        </p>
                                        <div className="tutor-stats">
                                            <span className="rating">⭐ {tutor.tutorProfile?.rating?.average || 0}/5</span>
                                            <span className="experience">📚 {tutor.tutorProfile?.experience || 0} năm</span>
                                        </div>
                                    </div>
                                    <div className="result-arrow">→</div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Courses Section */}
                    {searchResults.courses.length > 0 && (
                        <div className="search-section">
                            <div className="section-header">
                                <span className="section-icon">📚</span>
                                <span className="section-title">Khóa học ({searchResults.courses.length})</span>
                            </div>
                            {searchResults.courses.map(course => (
                                <div 
                                    key={course._id} 
                                    className="search-result-item course-item"
                                    onClick={() => handleCourseClick(course._id)}
                                >
                                    <div className="result-content">
                                        <div className="result-title">
                                            {highlightText(course.title, searchTerm)}
                                        </div>
                                        <p className="result-description">
                                            <span className="course-subject">{highlightText(course.subject, searchTerm)}</span>
                                            {course.tutor?.profile?.firstName && (
                                                <span className="course-tutor"> • Gia sư: {course.tutor.profile.firstName}</span>
                                            )}
                                        </p>
                                        <div className="course-details">
                                            <span className="course-duration">⏱️ {course.duration}h</span>
                                            <span className="course-level">🎯 {course.level}</span>
                                            <button 
                                                className="register-btn"
                                                onClick={(e) => bookCourse(course._id, e)}
                                            >
                                                Đăng ký
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default SearchBar;
