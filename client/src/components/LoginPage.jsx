import React, { useState } from 'react';
import {Link, useNavigate} from 'react-router-dom';
import './../styles/LoginPage.css';

// Import logo and background
// Use logo from public directory
const hcmutLogo = '/hcmut_logo.png';

const API_BASE_URL = 'http://localhost:5000/api';

const LoginPage = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    
    const handleTitleClick = () => {
        navigate('/');
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        // Clear error when user starts typing
        if (error) setError('');
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password
                })
            });

            const data = await response.json();

            if (data.success) {
                // Store JWT token in localStorage
                localStorage.setItem('token', data.data.token);
                localStorage.setItem('user', JSON.stringify(data.data.user));
                
                // Navigate based on user role
                const userRole = data.data.user?.role;
                if (userRole === 'tutor') {
                    navigate('/tutor-dashboard');
                } else {
                    navigate('/dashboard');
                }
            } else {
                setError(data.message || 'Đăng nhập thất bại');
            }
        } catch (error) {
            console.error('Login error:', error);
            setError('Lỗi kết nối server. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <div className="login-page">
            
            {/* 1. Header: Logo và tên trường - Giống HomePage */}
            <div className="header-bar">
                
                {/* Phần 1: Logo và tên ĐHQG (Cột Trái) */}
                <div className="logo-section">
                    <img src={hcmutLogo} alt="Logo Bách Khoa" className="logo" />
                    <div className="university-names">
                        <p className="main-name">ĐẠI HỌC QUỐC GIA THÀNH PHỐ HỒ CHÍ MINH</p>
                        <p className="sub-name highlight">TRƯỜNG ĐẠI HỌC BÁCH KHOA</p>
                    </div>
                </div>

                {/* Phần 2: Chữ tiếng Anh (Cột Phải) */}
                <div className="english-text">
                    <div className="english-names">
                        <p className="english-main-name">VIETNAM NATIONAL UNIVERSITY</p>
                        <p className="english-sub-name">HO CHI MINH CITY UNIVERSITY OF TECHNOLOGY</p>
                    </div>
                </div>
            </div>

            {/* 2. Nội dung chính: Form đăng nhập */}
            <div className="main-content">
                {/* Khi ấn Tutor System sẽ quay về homepage */}
                <h1 className="title" onClick={handleTitleClick}>Tutor System</h1>
                
                <form className="login-form" onSubmit={handleLogin}>
                    {error && (
                        <div className="error-message" style={{
                            color: '#d32f2f',
                            backgroundColor: '#ffebee',
                            padding: '10px',
                            borderRadius: '4px',
                            marginBottom: '15px',
                            fontSize: '14px',
                            textAlign: 'center'
                        }}>
                            {error}
                        </div>
                    )}
                    
                    <div className="form-group">
                        <label htmlFor="email">Nhập Email:</label>
                        <input 
                            type="email" 
                            id="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            placeholder="Email (@hcmut.edu.vn)"
                            required
                            maxLength="50"
                            className="form-input"
                            disabled={loading}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Mật khẩu:</label>
                        <input 
                            type="password" 
                            id="password"
                            name="password"
                            value={formData.password}
                            onChange={handleInputChange}
                            placeholder="Nhập mật khẩu"
                            required
                            minLength="6"
                            className="form-input"
                            disabled={loading}
                        />
                    </div>
                    
                    <button 
                        type="submit" 
                        className="login-submit-button"
                        disabled={loading}
                        style={{
                            opacity: loading ? 0.7 : 1,
                            cursor: loading ? 'not-allowed' : 'pointer'
                        }}
                    >
                        {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                    </button>
                    
                    <div style={{ textAlign: 'center', marginTop: '15px', fontSize: '14px', color: '#666' }}>
                        <p>Sử dụng email HCMUT và mật khẩu để đăng nhập</p>
                        <p>Hệ thống sẽ phân quyền tự động dựa trên thông tin tài khoản</p>
                    </div>
                </form>
            </div>

            {/* 3. Footer: Copyright */}
            <div className="footer">
                <p>© 2025 HCMUT - Tutor System</p>
            </div>
            
        </div>
    );
}

export default LoginPage;
