
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Play } from "lucide-react"; 



import {X} from 'lucide-react';




export  const ProductViewModal = ({ product, onClose }) => {
	if (!product) return null;

	const formatCurrency = (amount) => {
		if (!amount) return '₹0';
		return new Intl.NumberFormat('en-IN', {
			style: 'currency',
			currency: 'INR',
			minimumFractionDigits: 0,
		}).format(amount);
	};

	return (
		<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
			<div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
				<div className="flex items-center justify-between p-6 border-b">
					<h2 className="text-xl font-semibold">{product.name}</h2>
					<Button variant="ghost" size="sm" onClick={onClose}>
						<X className="w-4 h-4" />
					</Button>
				</div>

				<div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
						{/* Images Section */}

<div className="space-y-4">
  {/* Main Image */}
  {product.imageUrl && (
    <div className="aspect-square rounded-lg overflow-hidden bg-gray-100">
      <img
        src={product.imageUrl}
        alt={product.name}
        className="w-full h-full object-cover"
      />
    </div>
  )}

  {/* Gallery (can contain both images + videos) */}
  {product.gallery && product.gallery.length > 0 && (
    <div className="grid grid-cols-3 gap-2">
      {product.gallery.map((item, index) => (
        <div
          key={item._id || index}
          className="aspect-square rounded-lg overflow-hidden bg-gray-100 relative"
        >
          {item.type === "video" ? (
            <>
              <video
                src={item.url}
                poster={item.poster} // optional thumbnail from Cloudinary
                className="w-full h-full object-cover"
                muted
              />
              {/* Play icon overlay */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <Play className="w-8 h-8 text-white opacity-80" />
              </div>
            </>
          ) : (
            <img
              src={item.url}
              alt={`Gallery ${index + 1}`}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      ))}
    </div>
  )}
</div>


						{/* Product Details */}
						<div className="space-y-4">
							<div>
								<h3 className="text-lg font-semibold mb-2">Product Details</h3>
								<div className="space-y-3">
									<div>
										<Label className="text-sm font-medium text-gray-600">
											Category
										</Label>
										<p className="text-gray-900">{product.category}</p>
									</div>

									<div>
										<Label className="text-sm font-medium text-gray-600">
											Price Range
										</Label>
										<p className="text-gray-900">
											{formatCurrency(product.priceRange?.min)} -{' '}
											{formatCurrency(product.priceRange?.max)}
										</p>
									</div>

									{product.consultationFee > 0 && (
										<div>
											<Label className="text-sm font-medium text-gray-600">
												Consultation Fee
											</Label>
											<p className="text-gray-900">
												{formatCurrency(product.consultationFee)}
											</p>
										</div>
									)}

									<div>
										<Label className="text-sm font-medium text-gray-600">
											Status
										</Label>
										<Badge
											className={`ml-2 ${
												product.status === 'active'
													? 'bg-green-100 text-green-800'
													: product.status === 'inactive'
													? 'bg-red-100 text-red-800'
													: 'bg-yellow-100 text-yellow-800'
											}`}>
											{product.status}
										</Badge>
									</div>
								</div>
							</div>

							<div>
								<Label className="text-sm font-medium text-gray-600">
									Short Description
								</Label>
								<p className="text-gray-900 mt-1">{product.shortDescription}</p>
							</div>

							{product.fullDescription && (
								<div>
									<Label className="text-sm font-medium text-gray-600">
										Full Description
									</Label>
									<p className="text-gray-900 mt-1">
										{product.fullDescription}
									</p>
								</div>
							)}

							{product.features && product.features.length > 0 && (
								<div>
									<Label className="text-sm font-medium text-gray-600">
										Features
									</Label>
									<ul className="list-disc list-inside text-gray-900 mt-1">
										{product.features.map((feature, index) => (
											<li key={index}>{feature}</li>
										))}
									</ul>
								</div>
							)}

							{product.tags && product.tags.length > 0 && (
								<div>
									<Label className="text-sm font-medium text-gray-600">
										Tags
									</Label>
									<div className="flex flex-wrap gap-2 mt-1">
										{product.tags.map((tag, index) => (
											<Badge key={index} variant="outline">
												{tag}
											</Badge>
										))}
									</div>
								</div>
							)}

							<div className="grid grid-cols-2 gap-4 pt-4 border-t">
								<div>
									<Label className="text-sm font-medium text-gray-600">
										Views
									</Label>
									<p className="text-gray-900">{product.views || 0}</p>
								</div>
								<div>
									<Label className="text-sm font-medium text-gray-600">
										Rating
									</Label>
									<p className="text-gray-900">{product.rating || 0}</p>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
};