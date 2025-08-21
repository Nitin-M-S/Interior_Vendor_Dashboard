// src/App.jsx - FIXED routing structure
import React from 'react';
import { Provider } from 'react-redux';
import {
	Navigate,
	Route,
	BrowserRouter as Router,
	Routes,
} from 'react-router-dom';
import AuthGuard from './AuthGuard';
import VendorLayout from './components/VendorLayout';
import VendorLogin from './components/VendorLogin';
import ProductDetail from './pages/ProductDetail';
import { store } from './store';

// Import components
import AddCategory from './pages/AddCategory';
import AddProduct from './pages/AddProduct';
import ListCategories from './pages/ListCategories';
import ListProducts from './pages/ListProducts';
import Messages from './pages/Messages';
import Reviews from './pages/Reviews';
import VendorDashboard from './pages/VendorDashboard';
import VendorDetail from './pages/VendorDetail';
import VendorDetailsForm from './pages/VendorDetailsForm';
import VendorRegistration from './pages/VendorRegistration';
import Views from './pages/Views';
import AddPost from './pages/AddPost';

class ErrorBoundary extends React.Component {
	constructor(props) {
		super(props);
		this.state = { hasError: false, error: null, errorInfo: null };
	}

	static getDerivedStateFromError(error) {
		return { hasError: true, error };
	}

	componentDidCatch(error, errorInfo) {
		console.error('ErrorBoundary caught an error:', error, errorInfo);
		this.setState({
			error,
			errorInfo: errorInfo || { componentStack: 'No stack trace available' },
		});
	}

	render() {
		if (this.state.hasError) {
			return (
				<div className="min-h-screen flex items-center justify-center bg-gray-50">
					<div className="max-w-md w-full bg-white shadow-lg rounded-lg p-6">
						<h2 className="text-lg font-semibold text-red-600 mb-4">
							Something went wrong
						</h2>
						<p className="text-gray-600 mb-4">
							An error occurred while loading the application.
						</p>
						<button
							onClick={() => window.location.reload()}
							className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
							Please refresh the page
						</button>
					</div>
				</div>
			);
		}

		return this.props.children;
	}
}

function App() {
	return (
		<Provider store={store}>
			<ErrorBoundary>
				<Router>
					<Routes>
						<Route path="/login" element={<VendorLogin />} />
						<Route
							path="/vendor/registration"
							element={<VendorRegistration />}
						/>
						<Route
							path="/vendor/registration/details"
							element={<VendorDetailsForm />}
						/>

						<Route path="/products/:id" element={<ProductDetail />} />

						<Route
							path="/vendor/*"
							element={
								<AuthGuard>
									<VendorLayout>
										<Routes>
											<Route path='posts' element={<AddPost/>} />
											<Route path="dashboard" element={<VendorDashboard />} />
											<Route path="vendor-detail" element={<VendorDetail />} />
											<Route path="add-category" element={<AddCategory />} />
											<Route path="add-product" element={<AddProduct />} />
											<Route
												path="list-categories"
												element={<ListCategories />}
											/>
											<Route path="list-products" element={<ListProducts />} />
											<Route path="messages" element={<Messages />} />
											<Route path="reviews" element={<Reviews />} />
											<Route path="views" element={<Views />} />
											<Route
												path=""
												element={<Navigate to="dashboard" replace />}
											/>
										</Routes>
									</VendorLayout>
								</AuthGuard>
							}
						/>

						{/* ✅ Catch all redirect */}
						<Route path="*" element={<Navigate to="/login" replace />} />
					</Routes>
				</Router>
			</ErrorBoundary>
		</Provider>
	);
}

export default App;
