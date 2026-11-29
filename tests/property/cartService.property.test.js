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
const CartItem = require('../../models/cartItem');

describe('CartService - Property/Fuzz testing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('[Fuzzing] should reject 100 generated invalid quantities', async () => {
    const generatedInputs = [];

    // Generador determinista: 100 cantidades inválidas.
    for (let i = 0; i < 100; i++) {
      const value = i % 3;

      if (value === 0) {
        generatedInputs.push(-(i + 1));
      } else if (value === 1) {
        generatedInputs.push(0);
      } else {
        generatedInputs.push(i + 0.5);
      }
    }

    let rejectedInputs = 0;

    for (const quantity of generatedInputs) {
      await expect(
        CartService.addItemToCart(1, 1, quantity)
      ).rejects.toThrow('Quantity must be a positive integer');

      rejectedInputs++;
    }

    // Oráculo: ninguna entrada inválida debe crear un artículo.
    expect(rejectedInputs).toBe(100);
    expect(CartItem.create).not.toHaveBeenCalled();
  });
});