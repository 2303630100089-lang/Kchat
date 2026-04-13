import Product from '../models/Product.js';
import Review from '../models/Review.js';

const createProduct = async (req, res) => {
  try {
    const { title, description, price, category, images, location } = req.body;
    const sellerId = req.headers['x-user-id'] || req.body.sellerId;
    if (!sellerId) return res.status(401).json({ error: 'Unauthorized' });
    
    // Ensure location has coordinates for 2dsphere index
    const processedLocation = location ? {
      type: 'Point',
      coordinates: location.coordinates || [0, 0],
      address: location.address || ''
    } : undefined;

    const product = new Product({ 
      sellerId, 
      title, 
      description, 
      price, 
      category, 
      images, 
      location: processedLocation 
    });
    
    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getProducts = async (req, res) => {
  try {
    const { category, minPrice, maxPrice, search, status } = req.query;
    const query = { status: status || 'available' };

    if (category) query.category = category;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) query.$text = { $search: search };

    const products = await Product.find(query).sort({ createdAt: -1 }).lean();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { status } = req.body; // 'available', 'sold', 'deleted'
    const sellerId = req.headers['x-user-id'];
    if (!sellerId) return res.status(401).json({ error: 'Unauthorized' });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    if (product.sellerId !== sellerId) {
      return res.status(403).json({ error: 'Forbidden: You can only update your own products' });
    }

    product.status = status;
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const toggleWishlist = async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || req.body.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });

    if (product.wishlist.includes(userId)) {
      product.wishlist = product.wishlist.filter(id => id !== userId);
    } else {
      product.wishlist.push(userId);
    }
    await product.save();
    res.json({ wishlist: product.wishlist });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const addReview = async (req, res) => {
  try {
    const { rating, comment, images, isVerifiedPurchase } = req.body;
    const userId = req.headers['x-user-id'] || req.body.userId;
    const productId = req.params.id;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const review = new Review({ productId, userId, rating, comment, images, isVerifiedPurchase });
    await review.save();

    // Update Product average rating
    const product = await Product.findById(productId);
    const newCount = product.reviewCount + 1;
    const newAvg = (product.avgRating * product.reviewCount + rating) / newCount;

    product.reviewCount = newCount;
    product.avgRating = newAvg;
    await product.save();

    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ productId: req.params.id }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const voteHelpful = async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] || req.body.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const review = await Review.findById(req.params.reviewId);
    if (!review) return res.status(404).json({ error: 'Review not found' });

    if (review.helpfulVotes.includes(userId)) {
      review.helpfulVotes = review.helpfulVotes.filter(id => id !== userId);
    } else {
      review.helpfulVotes.push(userId);
    }
    await review.save();
    res.json({ helpfulVotes: review.helpfulVotes });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export default { createProduct, getProducts, getProductById, updateStatus, toggleWishlist, addReview, getReviews, voteHelpful };