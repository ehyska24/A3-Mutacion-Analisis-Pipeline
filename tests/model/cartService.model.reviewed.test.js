jest.mock('../../models/cart', () => ({
  create: jest.fn(),
  findByPk: jest.fn()
}));

jest.mock('../../models/cartItem', () => ({
  findOne: jest.fn(),
  findAll: jest.fn(),
  create: jest.fn(),
  findByPk: jest.fn()
}));

jest.mock('../../models/product', () => ({
  findByPk: jest.fn()
}));

const CartService = require('../../services/cartService');
const Cart = require('../../models/cart');
const CartItem = require('../../models/cartItem');
const Product = require('../../models/product');

describe('CartService - pruebas revisadas de IA', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('addItemToCart', () => {
    it('[Inválida] should reject adding a nonexistent product', async () => {
      Product.findByPk.mockResolvedValue(null);

      await expect(
        CartService.addItemToCart(1, 999, 1)
      ).rejects.toThrow('Product not found');

      expect(Product.findByPk).toHaveBeenCalledWith(999);
      expect(CartItem.findOne).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('[Inválida] should reject zero quantity before querying the product', async () => {
      await expect(
        CartService.addItemToCart(1, 3, 0)
      ).rejects.toThrow('Quantity must be a positive integer');

      expect(Product.findByPk).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('[Inválida] should reject negative quantity before querying the product', async () => {
      await expect(
        CartService.addItemToCart(1, 3, -2)
      ).rejects.toThrow('Quantity must be a positive integer');

      expect(Product.findByPk).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('[Límite] should allow adding a new item with quantity equal to inventory', async () => {
      const createdItem = {
        id: 20,
        cartId: 1,
        productId: 3,
        quantity: 5
      };

      Product.findByPk.mockResolvedValue({
        id: 3,
        inventory: 5,
        price: 20
      });

      CartItem.findOne.mockResolvedValue(null);
      CartItem.create.mockResolvedValue(createdItem);

      const result = await CartService.addItemToCart(1, 3, 5);

      expect(CartItem.create).toHaveBeenCalledWith({
        cartId: 1,
        productId: 3,
        quantity: 5
      });
      expect(result).toEqual(createdItem);
    });

    it('[Límite] should allow increasing an existing item up to inventory', async () => {
      const existingItem = {
        id: 7,
        cartId: 1,
        productId: 3,
        quantity: 2,
        save: jest.fn().mockResolvedValue(true)
      };

      Product.findByPk.mockResolvedValue({
        id: 3,
        inventory: 5
      });

      CartItem.findOne.mockResolvedValue(existingItem);

      const result = await CartService.addItemToCart(1, 3, 3);

      expect(existingItem.quantity).toBe(5);
      expect(existingItem.save).toHaveBeenCalledTimes(1);
      expect(result).toBe(existingItem);
    });
  });

  describe('getCartItems', () => {
    it('[Inválida] should reject a non-numeric cart ID without querying the database', async () => {
      await expect(
        CartService.getCartItems('abc')
      ).rejects.toThrow('Cart ID should be a number');

      expect(Cart.findByPk).not.toHaveBeenCalled();
      expect(CartItem.findAll).not.toHaveBeenCalled();
    });

    it('[Inválida] should return null when the cart does not exist', async () => {
      Cart.findByPk.mockResolvedValue(null);

      const result = await CartService.getCartItems(999);

      expect(result).toBeNull();
      expect(Cart.findByPk).toHaveBeenCalledWith(999);
      expect(CartItem.findAll).not.toHaveBeenCalled();
    });
  });

  describe('updateCartItem', () => {
    it('[Inválida] should reject updating a nonexistent item', async () => {
      CartItem.findByPk.mockResolvedValue(null);

      await expect(
        CartService.updateCartItem(999, 2)
      ).rejects.toThrow('Item not found');

      expect(CartItem.findByPk).toHaveBeenCalledWith(999, {
        include: Product
      });
    });

    it('[Inválida] should not modify or save an item when quantity exceeds inventory', async () => {
      const existingItem = {
        id: 8,
        quantity: 2,
        Product: {
          inventory: 5
        },
        save: jest.fn()
      };

      CartItem.findByPk.mockResolvedValue(existingItem);

      await expect(
        CartService.updateCartItem(8, 6)
      ).rejects.toThrow('Not enough inventory available');

      expect(existingItem.quantity).toBe(2);
      expect(existingItem.save).not.toHaveBeenCalled();
    });
  });

  describe('removeCartItem', () => {
    it('[Inválida] should reject removing a nonexistent item', async () => {
      CartItem.findByPk.mockResolvedValue(null);

      await expect(
        CartService.removeCartItem(999)
      ).rejects.toThrow('Item not found');

      expect(CartItem.findByPk).toHaveBeenCalledWith(999);
    });
  });
});