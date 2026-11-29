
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

describe('CartService - pruebas adicionales generadas por IA', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createCart', () => {
    it('[Válida] should create a cart for a different user', async () => {
      const expectedCart = {
        id: 5,
        userId: 25,
        status: 'open'
      };

      Cart.create.mockResolvedValue(expectedCart);

      const result = await CartService.createCart(25);

      expect(Cart.create).toHaveBeenCalledTimes(1);
      expect(Cart.create).toHaveBeenCalledWith({ userId: 25 });
      expect(result).toEqual(expectedCart);
    });
  });

  describe('addItemToCart', () => {
    it('[Inválida] should reject a fractional quantity', async () => {
      await expect(
        CartService.addItemToCart(1, 3, 1.5)
      ).rejects.toThrow('Quantity must be a positive integer');

      expect(Product.findByPk).not.toHaveBeenCalled();
      expect(CartItem.findOne).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('[Inválida] should reject adding an item when inventory is zero', async () => {
      Product.findByPk.mockResolvedValue({
        id: 3,
        inventory: 0,
        price: 20
      });

      await expect(
        CartService.addItemToCart(1, 3, 1)
      ).rejects.toThrow('Not enough inventory available');

      expect(Product.findByPk).toHaveBeenCalledWith(3);
      expect(CartItem.findOne).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });

    it('[Inválida] should not save an existing item when accumulated quantity exceeds inventory', async () => {
      const existingItem = {
        id: 7,
        cartId: 1,
        productId: 3,
        quantity: 4,
        save: jest.fn()
      };

      Product.findByPk.mockResolvedValue({
        id: 3,
        inventory: 5
      });
      CartItem.findOne.mockResolvedValue(existingItem);

      await expect(
        CartService.addItemToCart(1, 3, 2)
      ).rejects.toThrow('Not enough inventory available');

      expect(existingItem.quantity).toBe(4);
      expect(existingItem.save).not.toHaveBeenCalled();
      expect(CartItem.create).not.toHaveBeenCalled();
    });
  });

  describe('getCartItems', () => {
    it('[Válida] should calculate totals correctly for multiple cart items', async () => {
      const firstItem = {
        id: 1,
        quantity: 2,
        Product: {
          price: 50,
          taxRate: 0.10
        },
        toJSON: () => ({
          id: 1,
          quantity: 2,
          Product: {
            price: 50,
            taxRate: 0.10
          }
        })
      };

      const secondItem = {
        id: 2,
        quantity: 3,
        Product: {
          price: 20,
          taxRate: 0.05
        },
        toJSON: () => ({
          id: 2,
          quantity: 3,
          Product: {
            price: 20,
            taxRate: 0.05
          }
        })
      };

      Cart.findByPk.mockResolvedValue({ id: 1 });
      CartItem.findAll.mockResolvedValue([firstItem, secondItem]);

      const result = await CartService.getCartItems(1);

      expect(result.items).toHaveLength(2);

      expect(result.items[0].itemSubtotal).toBe(100);
      expect(result.items[0].itemTax).toBe(10);

      expect(result.items[1].itemSubtotal).toBe(60);
      expect(result.items[1].itemTax).toBe(3);

      expect(result.summary.subtotal).toBe(160);
      expect(result.summary.totalTax).toBe(13);
      expect(result.summary.total).toBe(173);
    });

    it('[Válida] should return zero totals when the cart has no items', async () => {
      Cart.findByPk.mockResolvedValue({ id: 4 });
      CartItem.findAll.mockResolvedValue([]);

      const result = await CartService.getCartItems(4);

      expect(result.items).toEqual([]);
      expect(result.summary).toEqual({
        subtotal: 0,
        totalTax: 0,
        total: 0
      });

      expect(CartItem.findAll).toHaveBeenCalledWith({
        where: { cartId: 4 },
        include: Product
      });
    });
  });

  describe('updateCartItem', () => {
    it('[Válida] should preserve the item and save the exact available inventory quantity', async () => {
      const mockItem = {
        id: 8,
        quantity: 1,
        Product: {
          inventory: 6
        },
        save: jest.fn().mockResolvedValue(true)
      };

      CartItem.findByPk.mockResolvedValue(mockItem);

      const result = await CartService.updateCartItem(8, 6);

      expect(CartItem.findByPk).toHaveBeenCalledWith(8, {
        include: Product
      });
      expect(mockItem.quantity).toBe(6);
      expect(mockItem.save).toHaveBeenCalledTimes(1);
      expect(result).toBe(mockItem);
    });
  });

  describe('removeCartItem', () => {
    it('[Válida] should destroy the item returned by the database', async () => {
      const mockItem = {
        id: 12,
        destroy: jest.fn().mockResolvedValue(true)
      };

      CartItem.findByPk.mockResolvedValue(mockItem);

      await CartService.removeCartItem(12);

      expect(CartItem.findByPk).toHaveBeenCalledWith(12);
      expect(mockItem.destroy).toHaveBeenCalledTimes(1);
    });
  });
});