// src/App.jsx - FIXED ErrorBoundary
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
import Views from './pages/Views';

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
				<div
					style={{
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center',
						height: '100vh',
						padding: '20px',
						textAlign: 'center',
					}}>
					<h1>Something went wrong.</h1>
					<p>Please refresh the page.</p>
					<button
						onClick={() => window.location.reload()}
						style={{
							marginTop: '20px',
							padding: '10px 20px',
							backgroundColor: '#3b82f6',
							color: 'white',
							border: 'none',
							borderRadius: '5px',
							cursor: 'pointer',
						}}>
						Refresh Page
					</button>

					{/* ✅ FIXED: Safe error display */}
					<details
						style={{
							marginTop: '20px',
							whiteSpace: 'pre-wrap',
							maxWidth: '80%',
						}}>
						<summary>Error Details</summary>
						{this.state.error && this.state.error.toString()}
						<br />
						{this.state.errorInfo && this.state.errorInfo.componentStack}
					</details>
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
							path="/vendor/*"
							element={
								<AuthGuard>
									<VendorLayout>
										<Routes>
											<Route path="dashboard" element={<VendorDashboard />} />
											<Route path="messages" element={<Messages />} />
											<Route path="views" element={<Views />} />
											<Route path="add-category" element={<AddCategory />} />
											<Route path="add-product" element={<AddProduct />} />
											<Route
												path="list-categories"
												element={<ListCategories />}
											/>
											<Route path="/products/:id" element={<ProductDetail />} />
											<Route path="list-products" element={<ListProducts />} />
											<Route path="reviews" element={<Reviews />} />
											<Route path="vendor-detail" element={<VendorDetail />} />
											<Route
												path=""
												element={<Navigate to="dashboard" replace />}
											/>
										</Routes>
									</VendorLayout>
								</AuthGuard>
							}
						/>

						{/* Default redirect */}
						<Route
							path="/"
							element={<Navigate to="/vendor/dashboard" replace />}
						/>
					</Routes>
				</Router>
			</ErrorBoundary>
		</Provider>
	);
}

export default App;
