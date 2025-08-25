// src/pages/VendorRegistration.jsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
	AlertCircle,
	CheckCircle,
	Eye,
	EyeOff,
	RefreshCw,
	UserPlus,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Import directly from your firebase config
import {
	auth,
	createUserWithEmailAndPassword,
	googleProvider,
	signInWithPopup,
	updateProfile,
} from '../firebase/config';

const VendorRegistration = () => {
	const navigate = useNavigate();

	const [formData, setFormData] = useState({
		name: '',
		email: '',
		password: '',
		confirmPassword: '',
	});
	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);
	const [notification, setNotification] = useState(null);
	const [formErrors, setFormErrors] = useState({});
	const [loading, setLoading] = useState(false);

	// Notification helper
	const addNotification = (notif) => {
		setNotification(notif);
		setTimeout(() => setNotification(null), notif.duration || 5000);
	};

	// Handle input changes
	const handleInputChange = (field, value) => {
		setFormData((prev) => ({
			...prev,
			[field]: value,
		}));

		if (formErrors[field]) {
			setFormErrors((prev) => ({
				...prev,
				[field]: '',
			}));
		}
	};

	// Validate form
	const validateForm = () => {
		const errors = {};

		if (!formData.name.trim()) {
			errors.name = 'Name is required';
		}

		if (!formData.email.trim()) {
			errors.email = 'Email is required';
		} else if (!/\S+@\S+\.\S+/.test(formData.email)) {
			errors.email = 'Please enter a valid email address';
		}

		if (!formData.password) {
			errors.password = 'Password is required';
		} else if (formData.password.length < 6) {
			errors.password = 'Password must be at least 6 characters';
		}

		if (!formData.confirmPassword) {
			errors.confirmPassword = 'Please confirm your password';
		} else if (formData.password !== formData.confirmPassword) {
			errors.confirmPassword = 'Passwords do not match';
		}

		setFormErrors(errors);
		return Object.keys(errors).length === 0;
	};

	// Handle email registration - ONLY Firebase auth
	const handleEmailRegistration = async (e) => {
		e.preventDefault();

		if (!validateForm()) {
			return;
		}

		setLoading(true);
		try {
			// ✅ ONLY create Firebase user - NO backend vendor creation
			const userCredential = await createUserWithEmailAndPassword(
				auth,
				formData.email,
				formData.password
			);

			// Update Firebase profile with name
			await updateProfile(userCredential.user, {
				displayName: formData.name,
			});

			console.log('✅ Firebase user created:', userCredential.user.uid);

			addNotification({
				type: 'success',
				message: 'Account created successfully! Please complete your profile.',
				duration: 3000,
			});

			// ✅ Store temp data for profile completion
			localStorage.setItem(
				'tempVendorData',
				JSON.stringify({
					name: formData.name,
					email: formData.email,
					phone: '',
					authProvider: 'email',
					firebaseUid: userCredential.user.uid,
					profileCompleted: false, // ✅ Flag to track completion
				})
			);

			// Navigate to details form
			setTimeout(() => {
				navigate('/vendor/registration/details');
			}, 1500);
		} catch (error) {
			console.error('❌ Email registration error:', error);

			// ✅ Better error handling for existing users
			let errorMessage = 'Registration failed. Please try again.';

			if (error.code === 'auth/email-already-in-use') {
				errorMessage =
					'This email is already registered. Please sign in instead.';
			} else if (error.code === 'auth/weak-password') {
				errorMessage = 'Password is too weak. Please use a stronger password.';
			} else if (error.code === 'auth/invalid-email') {
				errorMessage = 'Please enter a valid email address.';
			}

			addNotification({
				type: 'error',
				message: errorMessage,
				duration: 5000,
			});
		} finally {
			setLoading(false);
		}
	};

	// Handle Google registration - ONLY Firebase auth
	const handleGoogleRegistration = async () => {
		setLoading(true);
		try {
			// ✅ ONLY sign in with Google - NO backend vendor creation
			const result = await signInWithPopup(auth, googleProvider);
			const user = result.user;

			console.log('✅ Google user created:', user.uid);

			addNotification({
				type: 'success',
				message: 'Google account connected! Please complete your profile.',
				duration: 3000,
			});

			// ✅ Store temp data for profile completion
			localStorage.setItem(
				'tempVendorData',
				JSON.stringify({
					name: user.displayName || 'Google User',
					email: user.email,
					phone: '',
					authProvider: 'google',
					firebaseUid: user.uid,
					googlePhotoURL: user.photoURL || null,
					profileCompleted: false, // ✅ Flag to track completion
				})
			);

			// Navigate to details form
			setTimeout(() => {
				navigate('/vendor/registration/details');
			}, 1500);
		} catch (error) {
			console.error('❌ Google registration error:', error);

			// ✅ Better error handling
			let errorMessage = 'Google registration failed. Please try again.';

			if (error.code === 'auth/popup-closed-by-user') {
				errorMessage = 'Sign-up was cancelled. Please try again.';
			} else if (error.code === 'auth/popup-blocked') {
				errorMessage = 'Popup was blocked. Please allow popups for this site.';
			}

			addNotification({
				type: 'error',
				message: errorMessage,
				duration: 5000,
			});
		} finally {
			setLoading(false);
		}
	};
	useEffect(() => {
		return () => {
			// Cleanup function - if user leaves without completing
			const tempData = localStorage.getItem('tempVendorData');
			if (tempData) {
				const parsed = JSON.parse(tempData);
				if (!parsed.profileCompleted) {
					console.log('🧹 Cleaning up incomplete registration');
					// Could call a cleanup API here if needed
				}
			}
		};
	}, []);
	return (
		<div className="h-screen w-screen flex bg-gray-50">
  {/* Left Side Image */}
  <div className="hidden md:block md:w-1/2 h-full">
    <img
      src="https://images.pexels.com/photos/667838/pexels-photo-667838.jpeg"
      alt="Interior Design Vendor Login"
      className="h-full w-full object-cover"
    />
  </div>

  {/* Right Side Form */}
  <div className="w-full md:w-1/2 h-full flex items-center justify-center px-6 lg:px-12">
    <div className="max-w-md w-full space-y-8">
      {/* Header */}
      <div className="text-center">
        <h2 className="mt-6 text-3xl font-bold text-gray-900">
          Join as a Vendor
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          Create your account to start showcasing your interior design services
        </p>
      </div>

      {/* Notification */}
      {notification && (
        <div
          className={`p-4 rounded-md border-l-4 ${
            notification.type === 'success'
              ? 'bg-green-50 border-green-400 text-green-700'
              : 'bg-red-50 border-red-400 text-red-700'
          }`}
        >
          <div className="flex items-center">
            {notification.type === 'success' ? (
              <CheckCircle className="h-5 w-5 mr-3" />
            ) : (
              <AlertCircle className="h-5 w-5 mr-3" />
            )}
            {notification.message}
          </div>
        </div>
      )}

      {/* Registration Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-center">Create Your Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Google Registration */}
          <div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleRegistration}
              disabled={loading}
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
              )}
              Continue with Google
            </Button>
          </div>

          {/* Separator */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <Separator className="w-full" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">
                Or continue with email
              </span>
            </div>
          </div>

          {/* Email Registration Form */}
          <form onSubmit={handleEmailRegistration} className="space-y-4">
            {/* Full Name */}
            <div>
              <Label htmlFor="name">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter your full name"
                className={formErrors.name ? 'border-red-500' : ''}
              />
              {formErrors.name && (
                <p className="text-sm text-red-500 mt-1">{formErrors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <Label htmlFor="email">
                Email Address <span className="text-red-500">*</span>
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="Enter your email address"
                className={formErrors.email ? 'border-red-500' : ''}
              />
              {formErrors.email && (
                <p className="text-sm text-red-500 mt-1">{formErrors.email}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password">
                Password <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="Create a password (min 6 characters)"
                  className={formErrors.password ? 'border-red-500' : ''}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
              {formErrors.password && (
                <p className="text-sm text-red-500 mt-1">
                  {formErrors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <Label htmlFor="confirmPassword">
                Confirm Password <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    handleInputChange('confirmPassword', e.target.value)
                  }
                  placeholder="Confirm your password"
                  className={formErrors.confirmPassword ? 'border-red-500' : ''}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
              {formErrors.confirmPassword && (
                <p className="text-sm text-red-500 mt-1">
                  {formErrors.confirmPassword}
                </p>
              )}
            </div>

            {/* Submit */}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Create Account
                </>
              )}
            </Button>
          </form>

          {/* Login Link */}
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="text-blue-600 hover:text-blue-500 font-medium"
              >
                Sign in here
              </button>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</div>

	);
};

export default VendorRegistration;
